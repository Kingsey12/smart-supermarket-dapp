// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract SmartSupermarket is ReentrancyGuard {
    struct Product {
        uint256 id;
        string name;
        uint256 price;
        uint256 stock;
        bool exists;
    }

    error OnlyOwnerAllowed();
    error ProductDoesNotExist();
    error InsufficientStock();
    error IncorrectETHAmount(uint256 expected, uint256 provided);
    error PaymentFailed();

    address public immutable owner;
    uint256 public nextProductId = 1;
    mapping(uint256 => Product) public products;

    event ProductAdded(
        uint256 indexed id,
        string name,
        uint256 price,
        uint256 stock
    );
    event StockUpdated(uint256 indexed id, uint256 newStock);
    event ProductPurchased(
        uint256 indexed id,
        address indexed buyer,
        uint256 quantity,
        uint256 totalPrice
    );
    event FundsWithdrawn(address indexed owner, uint256 amount);

    modifier onlyOwner() {
        if (msg.sender != owner) revert OnlyOwnerAllowed();
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function addProduct(
        string calldata name,
        uint256 price,
        uint256 stock
    ) external onlyOwner returns (uint256 id) {
        id = nextProductId++;
        products[id] = Product({
            id: id,
            name: name,
            price: price,
            stock: stock,
            exists: true
        });

        emit ProductAdded(id, name, price, stock);
    }

    function updateStock(uint256 id, uint256 newStock) external onlyOwner {
        Product storage product = products[id];
        if (!product.exists) revert ProductDoesNotExist();

        product.stock = newStock;
        emit StockUpdated(id, newStock);
    }

    function buyProduct(
        uint256 id,
        uint256 quantity
    ) external payable nonReentrant {
        Product storage product = products[id];
        if (!product.exists) revert ProductDoesNotExist();
        if (quantity == 0 || product.stock < quantity) {
            revert InsufficientStock();
        }

        uint256 totalPrice = product.price * quantity;
        if (msg.value < totalPrice) {
            revert IncorrectETHAmount(totalPrice, msg.value);
        }

        // Effects happen before the refund interaction (CEI).
        product.stock -= quantity;
        emit ProductPurchased(id, msg.sender, quantity, totalPrice);

        uint256 refund = msg.value - totalPrice;
        if (refund > 0) {
            (bool success, ) = payable(msg.sender).call{value: refund}("");
            if (!success) revert PaymentFailed();
        }
    }

    function withdrawFunds() external onlyOwner nonReentrant {
        uint256 amount = address(this).balance;
        (bool success, ) = payable(owner).call{value: amount}("");
        if (!success) revert PaymentFailed();

        emit FundsWithdrawn(owner, amount);
    }
}
