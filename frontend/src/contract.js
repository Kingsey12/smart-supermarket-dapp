import { ethers } from "ethers";
import artifact from "@contract-artifact";
import deployment from "./deployment.json";

export const contractAddress = deployment.address;
export const contractAbi = artifact.abi;

export function requireWallet() {
  if (!window.ethereum) {
    throw new Error("MetaMask를 찾을 수 없습니다. MetaMask 확장 프로그램을 설치하세요.");
  }
}

async function switchToSepoliaNetwork() {
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0xaa36a7" }],
    });
  } catch (error) {
    if (error.code !== 4902) throw error;
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: "0xaa36a7",
          chainName: "Sepolia",
          nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
          rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
          blockExplorerUrls: ["https://sepolia.etherscan.io"],
        },
      ],
    });
  }
}

export async function connectWallet() {
  requireWallet();
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const initialNetwork = await provider.getNetwork();
  if (initialNetwork.chainId !== 11155111n) {
    await switchToSepoliaNetwork();
  }
  const connectedProvider = new ethers.BrowserProvider(window.ethereum);
  const network = await connectedProvider.getNetwork();
  const signer = await connectedProvider.getSigner();
  const address = await signer.getAddress();
  return {
    provider: connectedProvider,
    signer,
    contract: new ethers.Contract(contractAddress, contractAbi, signer),
    address,
    chainId: network.chainId.toString(),
  };
}

export function formatError(error) {
  if (error?.shortMessage) return error.shortMessage;
  if (error?.reason) return error.reason;
  if (error?.info?.error?.message) return error.info.error.message;
  return error?.message || "거래가 실행되지 않았습니다.";
}
