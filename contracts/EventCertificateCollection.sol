// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title EventCertificateCollection
 * @dev NFT collection for event certificates that anyone can mint
 * Each NFT represents a certificate with PDF stored on IPFS
 */
contract EventCertificateCollection is ERC721, ERC721URIStorage, Ownable {
    
    uint256 private _nextTokenId;
    
    // Mapping from token ID to certificate details
    mapping(uint256 => CertificateData) public certificates;
    
    // Mapping from user address to their certificate count
    mapping(address => uint256) public userCertificateCount;
    
    // Events
    event CertificateMinted(
        uint256 indexed tokenId,
        address indexed recipient,
        string eventName,
        string ipfsHash,
        string pdfUrl
    );
    
    struct CertificateData {
        string eventName;
        string participantName;
        string eventDate;
        string ipfsHash;
        string pdfUrl;
        address recipient;
        uint256 mintTimestamp;
    }
    
    constructor(address initialOwner) ERC721("Event Certificate Collection", "ECC") Ownable(initialOwner) {
        _nextTokenId = 1; // Start token IDs from 1
    }
    
    /**
     * @dev Mint a new certificate NFT
     * @param to Address to mint the NFT to
     * @param eventName Name of the event
     * @param participantName Name of the participant
     * @param eventDate Date of the event
     * @param ipfsHash IPFS hash of the certificate PDF
     * @param pdfUrl Direct URL to the PDF on IPFS
     * @param metadataURI Metadata URI for the NFT
     */
    function mintCertificate(
        address to,
        string memory eventName,
        string memory participantName,
        string memory eventDate,
        string memory ipfsHash,
        string memory pdfUrl,
        string memory metadataURI
    ) public returns (uint256) {
        uint256 tokenId = _nextTokenId;
        _nextTokenId++;
        
        // Mint the NFT
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, metadataURI);
        
        // Store certificate data
        certificates[tokenId] = CertificateData({
            eventName: eventName,
            participantName: participantName,
            eventDate: eventDate,
            ipfsHash: ipfsHash,
            pdfUrl: pdfUrl,
            recipient: to,
            mintTimestamp: block.timestamp
        });
        
        // Update user certificate count
        userCertificateCount[to]++;
        
        emit CertificateMinted(tokenId, to, eventName, ipfsHash, pdfUrl);
        
        return tokenId;
    }
    
    /**
     * @dev Batch mint certificates for multiple recipients
     */
    function batchMintCertificates(
        address[] memory recipients,
        string[] memory eventNames,
        string[] memory participantNames,
        string[] memory eventDates,
        string[] memory ipfsHashes,
        string[] memory pdfUrls,
        string[] memory metadataURIs
    ) public {
        require(recipients.length == eventNames.length, "Arrays length mismatch");
        require(recipients.length == participantNames.length, "Arrays length mismatch");
        require(recipients.length == eventDates.length, "Arrays length mismatch");
        require(recipients.length == ipfsHashes.length, "Arrays length mismatch");
        require(recipients.length == pdfUrls.length, "Arrays length mismatch");
        require(recipients.length == metadataURIs.length, "Arrays length mismatch");
        
        for (uint256 i = 0; i < recipients.length; i++) {
            mintCertificate(
                recipients[i],
                eventNames[i],
                participantNames[i],
                eventDates[i],
                ipfsHashes[i],
                pdfUrls[i],
                metadataURIs[i]
            );
        }
    }
    
    /**
     * @dev Get certificate data by token ID
     */
    function getCertificate(uint256 tokenId) public view returns (CertificateData memory) {
        require(_ownerOf(tokenId) != address(0), "Certificate does not exist");
        return certificates[tokenId];
    }
    
    /**
     * @dev Get all token IDs owned by an address
     */
    function getTokensByOwner(address owner) public view returns (uint256[] memory) {
        uint256 tokenCount = balanceOf(owner);
        uint256[] memory tokenIds = new uint256[](tokenCount);
        uint256 currentIndex = 0;
        
        for (uint256 i = 1; i < _nextTokenId; i++) {
            if (_ownerOf(i) == owner) {
                tokenIds[currentIndex] = i;
                currentIndex++;
            }
        }
        
        return tokenIds;
    }
    
    /**
     * @dev Get total number of certificates minted
     */
    function totalSupply() public view returns (uint256) {
        return _nextTokenId - 1;
    }
    
    /**
     * @dev Check if a certificate with specific IPFS hash exists
     */
    function certificateExists(string memory ipfsHash) public view returns (bool) {
        for (uint256 i = 1; i < _nextTokenId; i++) {
            if (_ownerOf(i) != address(0) && 
                keccak256(abi.encodePacked(certificates[i].ipfsHash)) == 
                keccak256(abi.encodePacked(ipfsHash))) {
                return true;
            }
        }
        return false;
    }
    
    /**
     * @dev Get certificate by IPFS hash
     */
    function getCertificateByHash(string memory ipfsHash) public view returns (uint256, CertificateData memory) {
        for (uint256 i = 1; i < _nextTokenId; i++) {
            if (_ownerOf(i) != address(0) && 
                keccak256(abi.encodePacked(certificates[i].ipfsHash)) == 
                keccak256(abi.encodePacked(ipfsHash))) {
                return (i, certificates[i]);
            }
        }
        revert("Certificate not found");
    }
    
    /**
     * @dev Emergency function to update certificate data (only owner)
     */
    function updateCertificateData(
        uint256 tokenId,
        string memory eventName,
        string memory participantName,
        string memory eventDate,
        string memory ipfsHash,
        string memory pdfUrl
    ) public onlyOwner {
        require(_ownerOf(tokenId) != address(0), "Certificate does not exist");
        
        certificates[tokenId].eventName = eventName;
        certificates[tokenId].participantName = participantName;
        certificates[tokenId].eventDate = eventDate;
        certificates[tokenId].ipfsHash = ipfsHash;
        certificates[tokenId].pdfUrl = pdfUrl;
    }
    
    // Override required functions
    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }
    
    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}