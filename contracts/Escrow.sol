// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "./Token.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract Escrow is AccessControl {
    bytes32 public constant SETTLER_ROLE = keccak256("SETTLER_ROLE");

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(SETTLER_ROLE, msg.sender);
    }

    function buyTokens(
        address tokenAddress,
        uint256 amount
    ) external payable {
        require(msg.value > 0, "ETH required");

        Token token = Token(tokenAddress);

        // ✅ auto-whitelist buyer
        if (!token.whitelisted(msg.sender)) {
            token.whitelist(msg.sender);
        }

        // ✅ mint tokens
        token.mint(msg.sender, amount);
    }

    receive() external payable {}
}
