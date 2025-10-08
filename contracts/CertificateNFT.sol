// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

/**
 * @title CertificateNFT
 * @dev NFT contract for minting and managing digital certificates
 */
contract CertificateNFT is ERC721, ERC721URIStorage, Ownable {
    using Counters for Counters.Counter;
    Counters.Counter private _tokenIdCounter;

    // Mapping from token ID to certificate details
    mapping(uint256 => CertificateDetails) public certificates;
    
    // Mapping to track if an address has received a certificate for a specific event
    mapping(address => mapping(string => bool)) public hasReceivedCertificate;

    struct CertificateDetails {
        string studentName;
        string eventName;
        string achievement;
        uint256 issueDate;
        address recipient;
        string ipfsHash;
    }

    // Events
    event CertificateMinted(
        uint256 indexed tokenId,
        address indexed recipient,
        string studentName,
        string eventName,
        string ipfsHash
    );

    constructor() ERC721("Certificate NFT", "CERT") Ownable(msg.sender) {
        // Start token IDs at 1
        _tokenIdCounter.increment();
    }

    /**
     * @dev Mint a new certificate NFT
     * @param recipient Address to receive the certificate
     * @param studentName Name of the student
     * @param eventName Name of the event
     * @param achievement Achievement or description
     * @param tokenURI IPFS URI for the certificate metadata
     * @param ipfsHash IPFS hash of the metadata
     */
    function mintCertificate(
        address recipient,
        string memory studentName,
        string memory eventName,
        string memory achievement,
        string memory tokenURI,
        string memory ipfsHash
    ) public onlyOwner returns (uint256) {
        require(recipient != address(0), "Invalid recipient address");
        require(bytes(studentName).length > 0, "Student name required");
        require(bytes(eventName).length > 0, "Event name required");
        require(bytes(tokenURI).length > 0, "Token URI required");

        uint256 tokenId = _tokenIdCounter.current();
        _tokenIdCounter.increment();

        // Mint the NFT
        _safeMint(recipient, tokenId);
        _setTokenURI(tokenId, tokenURI);

        // Store certificate details
        certificates[tokenId] = CertificateDetails({
            studentName: studentName,
            eventName: eventName,
            achievement: achievement,
            issueDate: block.timestamp,
            recipient: recipient,
            ipfsHash: ipfsHash
        });

        // Mark that this address received a certificate for this event
        hasReceivedCertificate[recipient][eventName] = true;

        emit CertificateMinted(tokenId, recipient, studentName, eventName, ipfsHash);

        return tokenId;
    }

    /**
     * @dev Batch mint certificates
     * @param recipients Array of recipient addresses
     * @param studentNames Array of student names
     * @param eventNames Array of event names
     * @param achievements Array of achievements
     * @param tokenURIs Array of token URIs
     * @param ipfsHashes Array of IPFS hashes
     */
    function batchMintCertificates(
        address[] memory recipients,
        string[] memory studentNames,
        string[] memory eventNames,
        string[] memory achievements,
        string[] memory tokenURIs,
        string[] memory ipfsHashes
    ) public onlyOwner returns (uint256[] memory) {
        require(recipients.length == studentNames.length, "Array length mismatch");
        require(recipients.length == eventNames.length, "Array length mismatch");
        require(recipients.length == achievements.length, "Array length mismatch");
        require(recipients.length == tokenURIs.length, "Array length mismatch");
        require(recipients.length == ipfsHashes.length, "Array length mismatch");
        require(recipients.length <= 50, "Max 50 certificates per batch");

        uint256[] memory tokenIds = new uint256[](recipients.length);

        for (uint256 i = 0; i < recipients.length; i++) {
            tokenIds[i] = mintCertificate(
                recipients[i],
                studentNames[i],
                eventNames[i],
                achievements[i],
                tokenURIs[i],
                ipfsHashes[i]
            );
        }

        return tokenIds;
    }

    /**
     * @dev Get certificate details by token ID
     */
    function getCertificate(uint256 tokenId) public view returns (CertificateDetails memory) {
        require(_ownerOf(tokenId) != address(0), "Certificate does not exist");
        return certificates[tokenId];
    }

    /**
     * @dev Get total number of certificates minted
     */
    function totalSupply() public view returns (uint256) {
        return _tokenIdCounter.current() - 1;
    }

    /**
     * @dev Check if address has received certificate for an event
     */
    function checkCertificate(address recipient, string memory eventName) public view returns (bool) {
        return hasReceivedCertificate[recipient][eventName];
    }

    // Override required functions
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
