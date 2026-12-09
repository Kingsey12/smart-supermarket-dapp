# Smart Supermarket & Supply Chain DApp
Web page link: http://127.0.0.1:5173

## 프로젝트 소개

Smart Supermarket은 Ethereum 호환 블록체인에서 상품, 재고, 구매 결제 및
자금 인출을 관리하는 Web DApp입니다. Solidity 스마트 컨트랙트와 React/Vite
프론트엔드로 구성되며, MetaMask를 통해 실제 blockchain transaction을 실행할
수 있습니다.

## 주요 기능

- 상품 목록 조회
- Owner의 상품 등록
- Owner의 재고 수정
- ETH를 사용한 상품 구매
- 초과 결제 금액 자동 환불
- Owner의 누적 ETH 인출
- MetaMask wallet 연결
- transaction 상태 및 오류 표시
- 발표용 Demo 모드

### 발표용 Demo 모드

MetaMask를 연결하기 어려운 발표 환경에서는 화면의 **발표 데모 모드** 버튼을
누르세요. 샘플 상품, 구매, 재고 수정, 상품 추가 및 인출 화면을 보여줄 수
있습니다. Demo 모드는 blockchain transaction을 전송하지 않으며 변경 사항은
브라우저 메모리에만 유지됩니다. 실제 blockchain 기능을 사용하려면 MetaMask를
연결해야 합니다.

## 기술 스택

- Solidity `^0.8.20`
- Hardhat
- Ethers.js
- OpenZeppelin `ReentrancyGuard`
- React
- Vite
- MetaMask

## 스마트 컨트랙트

핵심 파일은 `contracts/SmartSupermarket.sol`입니다.

- `Product` 구조체: `id`, `name`, `price`, `stock`, `exists`
- `addProduct(name, price, stock)`: Owner 전용 상품 등록
- `updateStock(id, newStock)`: Owner 전용 재고 수정
- `buyProduct(id, quantity)`: 상품 구매 및 초과 금액 환불
- `withdrawFunds()`: Owner 전용 잔액 인출
- Custom errors: `OnlyOwnerAllowed`, `ProductDoesNotExist`,
  `InsufficientStock`, `IncorrectETHAmount`, `PaymentFailed`
- Events: `ProductAdded`, `StockUpdated`, `ProductPurchased`,
  `FundsWithdrawn`
- Checks-Effects-Interactions(CEI) 순서 및 OpenZeppelin `ReentrancyGuard`

## 설치 및 테스트

프로젝트 루트에서 실행하세요.

```powershell
cd C:\fanlar\blockchainprograming\project
npm install
npm run compile
npm test
```

테스트 결과에는 Owner 권한, 상품 관리, 결제, 환불, 재고 부족, 재진입 방어 및
자금 인출 검증이 포함됩니다.

## 로컬 blockchain과 DApp 실행

첫 번째 터미널:

```powershell
cd C:\fanlar\blockchainprograming\project
npx hardhat --config hardhat.config.cjs node
```

두 번째 터미널:

```powershell
cd C:\fanlar\blockchainprograming\project
npm run deploy:local -- --network localhost
```

세 번째 터미널:

```powershell
cd C:\fanlar\blockchainprograming\project\frontend
npm install
npm run dev
```

브라우저에서 다음 주소를 여세요.

```text
http://127.0.0.1:5173
```

Deployment script는 컨트랙트 주소를
`frontend/src/deployment.json`에 자동으로 기록하고, 테스트용 초기 상품 3개를
자동으로 등록합니다. MetaMask를 연결한 일반 사용자는 상품을 조회하고 구매할 수
있으며, 상품 등록과 재고 수정은 owner만 수행할 수 있습니다.

## MetaMask 로컬 네트워크 설정

```text
Network name: Hardhat Local
RPC URL: http://127.0.0.1:8545
Chain ID: 31338
Currency symbol: ETH
```

`npx hardhat node`가 출력하는 테스트 계정의 private key를 MetaMask에
가져오세요. 테스트 계정에는 실제 자금을 넣지 마세요.

## Sepolia 배포

환경 변수에 Sepolia RPC와 테스트용 wallet private key를 설정합니다.

```text
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
DEPLOYER_PRIVATE_KEY=0xYOUR_TEST_WALLET_PRIVATE_KEY
```

그 후 실행합니다.

```powershell
cd C:\fanlar\blockchainprograming\project
npm run deploy:sepolia
```

private key와 seed phrase를 소스 코드나 Git 저장소에 저장하지 마세요.

## 제출 과제 1

블록체인 DApp 개발 계획서는 다음 Word 문서에 있습니다.

[과제 1 - 블록체인 DApp 개발 계획](./docs/Topshiriq-1-Blockchain-DApp-KR.docx)

계획서에는 프로젝트 목표와 문제 정의, 서비스 개요, 기능 목록, 스마트
컨트랙트 설계, 개발 일정 및 팀 역할이 포함되어 있습니다.

## 디렉터리 구조

```text
project/
├── contracts/
│   ├── SmartSupermarket.sol
│   └── ReentrantBuyer.sol
├── test/
│   └── SmartSupermarket.test.js
├── scripts/
│   └── deploy.js
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── hardhat.config.js
└── README.md
```
