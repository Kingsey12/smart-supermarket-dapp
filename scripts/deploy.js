const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Deploying with ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Deployer balance: ${ethers.formatEther(balance)} ETH`);

  const Supermarket = await ethers.getContractFactory("SmartSupermarket");
  const supermarket = await Supermarket.deploy();
  await supermarket.waitForDeployment();

  console.log(`SmartSupermarket deployed to: ${supermarket.target}`);

  const initialProducts = [
    { name: "Milk", price: ethers.parseEther("0.001"), stock: 12 },
    { name: "Bread", price: ethers.parseEther("0.0007"), stock: 8 },
    { name: "Coffee", price: ethers.parseEther("0.0025"), stock: 5 },
  ];
  for (const product of initialProducts) {
    const transaction = await supermarket.addProduct(
      product.name,
      product.price,
      product.stock
    );
    await transaction.wait();
  }
  console.log(`Added ${initialProducts.length} initial products`);

  const deploymentPath = path.join(__dirname, "..", "frontend", "src", "deployment.json");
  fs.mkdirSync(path.dirname(deploymentPath), { recursive: true });
  fs.writeFileSync(
    deploymentPath,
    JSON.stringify(
      {
        address: supermarket.target,
        network: (await ethers.provider.getNetwork()).chainId.toString(),
      },
      null,
      2
    ) + "\n"
  );
  console.log(`Frontend deployment config written to: ${deploymentPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
