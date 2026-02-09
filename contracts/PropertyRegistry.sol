// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

contract PropertyRegistry {
    struct Property {
        string propertyId;
        address owner;
        address tokenAddress;
        uint256 appraisalValue;
        string documentsCID;
        bool active;
    }

    // Mapping from propertyId => Property
    mapping(string => Property) private properties;

    event PropertyRegistered(
        string propertyId,
        address owner,
        address tokenAddress,
        uint256 appraisalValue,
        string documentsCID
    );

    /**
     * @notice Register a new property
     */
    function registerProperty(
        string memory _propertyId,
        address _owner,
        address _tokenAddress,
        uint256 _appraisalValue,
        string memory _documentsCID
    ) external {
        require(bytes(_propertyId).length > 0, "Invalid propertyId");
        require(_owner != address(0), "Invalid owner");
        require(
            properties[_propertyId].owner == address(0),
            "Already registered"
        );

        properties[_propertyId] = Property({
            propertyId: _propertyId,
            owner: _owner,
            tokenAddress: _tokenAddress,
            appraisalValue: _appraisalValue,
            documentsCID: _documentsCID,
            active: true
        });

        emit PropertyRegistered(
            _propertyId,
            _owner,
            _tokenAddress,
            _appraisalValue,
            _documentsCID
        );
    }

    /**
     * @notice Get property details by propertyId
     * @dev This is REQUIRED for frontend + wagmi reads
     */
    function getProperty(string memory _propertyId)
        external
        view
        returns (
            string memory propertyId,
            address owner,
            address tokenAddress,
            uint256 appraisalValue,
            string memory documentsCID,
            bool active
        )
    {
        Property memory p = properties[_propertyId];
        require(p.owner != address(0), "Property not found");

        return (
            p.propertyId,
            p.owner,
            p.tokenAddress,
            p.appraisalValue,
            p.documentsCID,
            p.active
        );
    }

    /**
     * @notice Check if property exists (safe helper)
     */
    function propertyExists(string memory _propertyId)
        external
        view
        returns (bool)
    {
        return properties[_propertyId].owner != address(0);
    }
}
