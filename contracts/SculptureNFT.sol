// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract SculptureNFT is ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;
    mapping(string => bool) private _usedSerials;

    event Minted(uint256 indexed tokenId, string serialNumber, address indexed to);

    constructor() ERC721("SculptureNFT", "SCNFT") Ownable(msg.sender) {
        _nextTokenId = 1;
    }

    function mint(
        address to,
        string calldata uri,
        string calldata serialNumber
    ) external onlyOwner {
        require(!_usedSerials[serialNumber], "Serial number already used");

        uint256 tokenId = _nextTokenId;
        _nextTokenId++;

        _usedSerials[serialNumber] = true;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);

        emit Minted(tokenId, serialNumber, to);
    }
}
