const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SmartSupermarket", function () {
  async function deployFixture() {
    const [owner, buyer, other] = await ethers.getSigners();
    const Supermarket = await ethers.getContractFactory("SmartSupermarket");
    const supermarket = await Supermarket.deploy();
    await supermarket.waitForDeployment();
    return { supermarket, owner, buyer, other };
  }

  async function addProduct(supermarket, owner, price = 1n * 10n ** 15n, stock = 10n) {
    await supermarket.connect(owner).addProduct("Milk", price, stock);
    return { id: 1n, price, stock };
  }

  it("sets the deployer as owner and restricts administration", async function () {
    const { supermarket, owner, other } = await deployFixture();
    expect(await supermarket.owner()).to.equal(owner.address);

    await expect(
      supermarket.connect(other).addProduct("Bread", 1000, 5)
    ).to.be.revertedWithCustomError(supermarket, "OnlyOwnerAllowed");

    await addProduct(supermarket, owner);
    await expect(
      supermarket.connect(other).updateStock(1, 50)
    ).to.be.revertedWithCustomError(supermarket, "OnlyOwnerAllowed");
  });

  it("adds products and updates stock", async function () {
    const { supermarket, owner } = await deployFixture();
    await expect(supermarket.connect(owner).addProduct("Milk", 1000, 7))
      .to.emit(supermarket, "ProductAdded")
      .withArgs(1, "Milk", 1000, 7);

    const product = await supermarket.products(1);
    expect(product.id).to.equal(1);
    expect(product.name).to.equal("Milk");
    expect(product.price).to.equal(1000);
    expect(product.stock).to.equal(7);
    expect(product.exists).to.equal(true);

    await expect(supermarket.connect(owner).updateStock(1, 20))
      .to.emit(supermarket, "StockUpdated")
      .withArgs(1, 20);
    expect((await supermarket.products(1)).stock).to.equal(20);
  });

  it("accepts an exact payment and reduces stock", async function () {
    const { supermarket, owner, buyer } = await deployFixture();
    const { price } = await addProduct(supermarket, owner, 1000n, 4n);

    await expect(
      supermarket.connect(buyer).buyProduct(1, 2, { value: price * 2n })
    )
      .to.emit(supermarket, "ProductPurchased")
      .withArgs(1, buyer.address, 2, price * 2n);
    expect((await supermarket.products(1)).stock).to.equal(2);
    expect(await ethers.provider.getBalance(supermarket.target)).to.equal(price * 2n);
  });

  it("rejects unknown products, zero quantity, insufficient stock, and underpayment", async function () {
    const { supermarket, owner, buyer } = await deployFixture();
    await expect(
      supermarket.connect(buyer).buyProduct(99, 1, { value: 1000 })
    ).to.be.revertedWithCustomError(supermarket, "ProductDoesNotExist");

    const { price } = await addProduct(supermarket, owner, 1000n, 2n);
    await expect(
      supermarket.connect(buyer).buyProduct(1, 0, { value: 0 })
    ).to.be.revertedWithCustomError(supermarket, "InsufficientStock");
    await expect(
      supermarket.connect(buyer).buyProduct(1, 3, { value: 3000 })
    ).to.be.revertedWithCustomError(supermarket, "InsufficientStock");
    await expect(
      supermarket.connect(buyer).buyProduct(1, 1, { value: price - 1n })
    )
      .to.be.revertedWithCustomError(supermarket, "IncorrectETHAmount")
      .withArgs(price, price - 1n);
  });

  it("returns overpayment to the buyer", async function () {
    const { supermarket, owner, buyer } = await deployFixture();
    const { price } = await addProduct(supermarket, owner, 1000n, 2n);
    const payment = price + 700n;
    const before = await ethers.provider.getBalance(buyer.address);

    const tx = await supermarket.connect(buyer).buyProduct(1, 1, { value: payment });
    const receipt = await tx.wait();
    const gasPrice = receipt.gasPrice ?? receipt.effectiveGasPrice;
    const gasCost = receipt.gasUsed * gasPrice;
    const after = await ethers.provider.getBalance(buyer.address);

    expect(before - after - gasCost).to.equal(price);
    expect(await ethers.provider.getBalance(supermarket.target)).to.equal(price);
  });

  it("blocks reentrancy during the refund interaction", async function () {
    const { supermarket, owner } = await deployFixture();
    const { price } = await addProduct(supermarket, owner, 1000n, 2n);
    const ReentrantBuyer = await ethers.getContractFactory("ReentrantBuyer");
    const attacker = await ReentrantBuyer.deploy(supermarket.target);
    await attacker.waitForDeployment();

    await expect(
      attacker.buy(1, 1, { value: price + 1n })
    ).to.be.revertedWithCustomError(supermarket, "PaymentFailed");
    expect((await supermarket.products(1)).stock).to.equal(2);
  });

  it("allows only the owner to withdraw collected funds", async function () {
    const { supermarket, owner, buyer, other } = await deployFixture();
    const { price } = await addProduct(supermarket, owner, 1000n, 2n);
    await supermarket.connect(buyer).buyProduct(1, 1, { value: price });

    await expect(supermarket.connect(other).withdrawFunds())
      .to.be.revertedWithCustomError(supermarket, "OnlyOwnerAllowed");
    await expect(supermarket.connect(owner).withdrawFunds())
      .to.emit(supermarket, "FundsWithdrawn")
      .withArgs(owner.address, price);
    expect(await ethers.provider.getBalance(supermarket.target)).to.equal(0);
  });
});
