// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ISmartSupermarket {
    function buyProduct(uint256 id, uint256 quantity) external payable;
}

contract ReentrantBuyer {
    ISmartSupermarket public immutable supermarket;
    uint256 public productId;
    bool public attempted;

    constructor(address supermarketAddress) {
        supermarket = ISmartSupermarket(supermarketAddress);
    }

    function buy(uint256 id, uint256 quantity) external payable {
        productId = id;
        supermarket.buyProduct{value: msg.value}(id, quantity);
    }

    receive() external payable {
        if (!attempted) {
            attempted = true;
            supermarket.buyProduct{value: 0}(productId, 1);
        }
    }
}
