// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract Token is ERC20, AccessControl {
    bytes32 public constant COMPLIANCE_ROLE = keccak256("COMPLIANCE_ROLE");

    string public propertyId;
    mapping(address => bool) public whitelisted;

    event Whitelisted(address indexed user, bool status);

    constructor(
        string memory name_,
        string memory symbol_,
        string memory propertyId_
    ) ERC20(name_, symbol_) {
        propertyId = propertyId_;
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(COMPLIANCE_ROLE, msg.sender);
    }

    /* ========== COMPLIANCE FUNCTIONS ========== */
    function whitelist(address user) external onlyRole(COMPLIANCE_ROLE) {
        whitelisted[user] = true;
        emit Whitelisted(user, true);
    }

    function removeWhitelist(address user) external onlyRole(COMPLIANCE_ROLE) {
        whitelisted[user] = false;
        emit Whitelisted(user, false);
    }

    /* ========== TOKEN LOGIC ========== */
    function mint(address to, uint256 amount) external onlyRole(COMPLIANCE_ROLE) {

        require(whitelisted[to], "PropertyToken: recipient not whitelisted");
        _mint(to, amount);
    }
  
    /* ========== TRANSFER HOOK ========== */
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 amount
    ) internal override {
        // Only enforce whitelist on transfers (not mint/burn)
        if (from != address(0) && to != address(0)) {
            require(
                whitelisted[from] && whitelisted[to],
                "PropertyToken: both must be whitelisted"
            );
        }
        super._beforeTokenTransfer(from, to, amount);
    }
}
