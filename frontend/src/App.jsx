import { useCallback, useEffect, useState } from "react";
import { ethers } from "ethers";
import { connectWallet, contractAddress, formatError } from "./contract";

const EMPTY_PRODUCT = { name: "", price: "", stock: "" };
const DEMO_PRODUCTS = [
  { id: 1, name: "우유", price: 1000000000000000n, stock: 12n },
  { id: 2, name: "빵", price: 700000000000000n, stock: 8n },
  { id: 3, name: "커피", price: 2500000000000000n, stock: 5n },
];

function App() {
  const [session, setSession] = useState(null);
  const [products, setProducts] = useState([]);
  const [demoMode, setDemoMode] = useState(false);
  const [quantity, setQuantity] = useState({});
  const [newProduct, setNewProduct] = useState(EMPTY_PRODUCT);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadProducts = useCallback(async (activeSession = session) => {
    if (!activeSession?.contract) return;
    const total = Number(await activeSession.contract.nextProductId());
    const loaded = [];
    for (let id = 1; id < total; id += 1) {
      const product = await activeSession.contract.products(id);
      if (product.exists) {
        loaded.push({
          id: Number(product.id),
          name: product.name,
          price: product.price,
          stock: product.stock,
        });
      }
    }
    setProducts(loaded);
  }, [session]);

  useEffect(() => {
    if (!window.ethereum) return undefined;
    const handleAccountsChanged = () => window.location.reload();
    window.ethereum.on("accountsChanged", handleAccountsChanged);
    return () => window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
  }, []);

  async function runTransaction(action, successMessage) {
    setLoading(true);
    setError("");
    setStatus("Transaction kutilmoqda...");
    try {
      const tx = await action();
      await tx.wait();
      setStatus(successMessage);
      await loadProducts();
    } catch (transactionError) {
      setError(formatError(transactionError));
      setStatus("");
    } finally {
      setLoading(false);
    }
  }

  function startDemoMode() {
    setSession(null);
    setDemoMode(true);
    setProducts(DEMO_PRODUCTS.map((product) => ({ ...product })));
    setStatus("발표 데모 모드가 활성화되었습니다. 이 모드에서는 블록체인 거래가 전송되지 않습니다.");
    setError("");
  }

  async function handleConnect() {
    if (loading) return;
    setLoading(true);
    setError("");
    setStatus("MetaMask 연결을 요청하는 중...");
    try {
      if (!contractAddress) throw new Error("컨트랙트 주소를 찾을 수 없습니다. 먼저 배포를 진행하세요.");
      const connected = await connectWallet();
      setSession(connected);
      setDemoMode(false);
      setStatus(`연결됨: ${connected.address.slice(0, 6)}...${connected.address.slice(-4)}`);
      await loadProducts(connected);
    } catch (connectionError) {
      setError(formatError(connectionError));
      setStatus("");
    } finally {
      setLoading(false);
    }
  }

  async function addProduct(event) {
    event.preventDefault();
    const price = ethers.parseEther(newProduct.price || "0");
    if (demoMode) {
      setProducts((current) => [
        ...current,
        { id: current.length + 1, name: newProduct.name, price, stock: BigInt(newProduct.stock) },
      ]);
      setNewProduct(EMPTY_PRODUCT);
      setStatus("데모: 새 상품이 로컬로 추가되었습니다.");
      return;
    }
    await runTransaction(
      () => session.contract.addProduct(newProduct.name, price, newProduct.stock),
      "상품이 추가되었습니다."
    );
    setNewProduct(EMPTY_PRODUCT);
  }

  async function updateStock(productId, stock) {
    if (demoMode) {
      const newStock = BigInt(stock);
      setProducts((current) =>
        current.map((product) => (product.id === productId ? { ...product, stock: newStock } : product))
      );
      setStatus("데모: 재고가 로컬로 수정되었습니다.");
      return;
    }
    await runTransaction(
      () => session.contract.updateStock(productId, stock),
      "재고가 수정되었습니다."
    );
  }

  async function buyProduct(product) {
    const amount = Number(quantity[product.id] || 1);
    if (!Number.isInteger(amount) || amount < 1) {
      setError("수량은 최소 1개 이상이어야 합니다.");
      return;
    }
    if (demoMode) {
      if (BigInt(amount) > product.stock) {
        setError("데모: 재고가 부족합니다.");
        return;
      }
      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, stock: item.stock - BigInt(amount) } : item
        )
      );
      setStatus("데모: 구매 과정을 표시했습니다. 블록체인 거래는 전송되지 않았습니다.");
      return;
    }
    await runTransaction(
      () =>
        session.contract.buyProduct(product.id, amount, {
          value: product.price * BigInt(amount),
        }),
      "구매가 성공적으로 완료되었습니다."
    );
  }

  const isOwner = demoMode || (session && session.address.toLowerCase() === session.owner?.toLowerCase());

  useEffect(() => {
    if (!session?.contract) return;
    session.contract.owner().then((owner) => setSession((current) => ({ ...current, owner })));
  }, [session?.contract]);

  return (
    <main className="container">
      <header className="hero">
        <div>
          <p className="eyebrow">Ethereum 블록체인 DApp</p>
          <h1>Smart Supermarket</h1>
          <p className="subtitle">상품을 구매하고 공급망 재고를 관리하세요.</p>
        </div>
        <div className="hero-actions">
          <button className="secondary light" onClick={startDemoMode} disabled={loading}>발표 데모 모드</button>
          <button className="primary" onClick={handleConnect} disabled={loading}>
            {session ? `${session.address.slice(0, 6)}...${session.address.slice(-4)}` : "MetaMask 연결"}
          </button>
        </div>
      </header>

      {status && <div className="notice success">{status}</div>}
      {error && <div className="notice error">{error}</div>}
      {demoMode && <div className="notice demo">데모 모드: 샘플 데이터가 사용됩니다. 실제 구매를 위해서는 MetaMask를 연결하세요.</div>}
      {!contractAddress && !demoMode && (
        <div className="notice error">컨트랙트가 배포되지 않았습니다. `npx hardhat run scripts/deploy.js` 명령을 실행하세요.</div>
      )}

      <section>
        <div className="section-heading">
          <div>
            <p className="eyebrow">상품 판매점</p>
            <h2>상품</h2>
          </div>
          {session && <button className="secondary" onClick={() => loadProducts()} disabled={loading}>새로고침</button>}
        </div>
        <div className="product-grid">
          {products.map((product) => (
            <article className="card" key={product.id}>
              <span className="product-id">#{product.id}</span>
              <h3>{product.name}</h3>
              <p className="price">{ethers.formatEther(product.price)} ETH</p>
              <p className={product.stock ? "stock" : "stock empty"}>{product.stock.toString()}개 재고 있음</p>
              <div className="buy-row">
                <input
                  type="number"
                  min="1"
                  max={product.stock.toString()}
                  value={quantity[product.id] || 1}
                  onChange={(event) => setQuantity({ ...quantity, [product.id]: event.target.value })}
                />
                <button className="primary" onClick={() => buyProduct(product)} disabled={(!session && !demoMode) || !product.stock || loading}>
                구매하기
                </button>
              </div>
              {isOwner && (
                <div className="owner-row">
                  <input id={`stock-${product.id}`} type="number" min="0" defaultValue={product.stock.toString()} />
                  <button className="secondary" onClick={() => updateStock(product.id, document.getElementById(`stock-${product.id}`).value)} disabled={loading}>
                    재고 수정
                  </button>
                </div>
              )}
            </article>
          ))}
          {!products.length && (
            <div className="empty-state">
              {session
                ? "등록된 상품이 없습니다. 아래 소유자 패널에서 상품을 추가하세요."
                : "상품을 보려면 데모 모드 또는 MetaMask 연결을 선택하세요."}
            </div>
          )}
        </div>
      </section>

      {isOwner && (
        <section className="admin">
          <div className="section-heading"><div><p className="eyebrow">소유자 패널</p><h2>관리</h2></div></div>
          <form className="admin-form" onSubmit={addProduct}>
            <input required placeholder="상품명" value={newProduct.name} onChange={(event) => setNewProduct({ ...newProduct, name: event.target.value })} />
            <input required type="number" min="0" step="any" placeholder="가격 (ETH)" value={newProduct.price} onChange={(event) => setNewProduct({ ...newProduct, price: event.target.value })} />
            <input required type="number" min="0" placeholder="재고 수량" value={newProduct.stock} onChange={(event) => setNewProduct({ ...newProduct, stock: event.target.value })} />
            <button className="primary" disabled={loading}>상품 추가</button>
          </form>
          <button className="withdraw" onClick={() => demoMode ? setStatus("데모: 자금 인출 과정을 표시했습니다. 블록체인 거래는 전송되지 않았습니다.") : runTransaction(() => session.contract.withdrawFunds(), "자금이 인출되었습니다.")} disabled={loading}>
            누적 ETH 인출
          </button>
        </section>
      )}
    </main>
  );
}

export default App;
