// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

/**
 * @title EventCertificateNFT
 * @dev Single collection for all event certificates with automated minting
 */
contract EventCertificateNFT is ERC721, ERC721URIStorage, Ownable {
    using Counters for Counters.Counter;
    Counters.Counter private _tokenIdCounter;

    // Mapping from token ID to certificate metadata
    struct Certificate {
        string studentName;
        string eventName;
        string issueDate;
        uint256 timestamp;
        bool isValid;
    }

    mapping(uint256 => Certificate) public certificates;
    mapping(address => uint256[]) private _studentCertificates;
    
    // Events
    event CertificateMinted(
        uint256 indexed tokenId, 
        address indexed recipient, 
        string studentName,
        string eventName,
        string tokenURI
    );
    event CertificateRevoked(uint256 indexed tokenId);
    event CertificateRestored(uint256 indexed tokenId);

    constructor() ERC721("Event Certificate", "ECERT") Ownable(msg.sender) {
        // Token ID starts from 1
        _tokenIdCounter.increment();
    }

    /**
     * @dev Mint a certificate NFT to a recipient
     * @param recipient Address to receive the certificate
     * @param studentName Name of the student
     * @param eventName Name of the event
     * @param issueDate Date of issuance
     * @param metadataURI IPFS or metadata URI
     */
    function mintCertificate(
        address recipient,
        string memory studentName,
        string memory eventName,
        string memory issueDate,
        string memory metadataURI
    ) public onlyOwner returns (uint256) {
        uint256 tokenId = _tokenIdCounter.current();
        _tokenIdCounter.increment();

        _safeMint(recipient, tokenId);
        _setTokenURI(tokenId, metadataURI);

        certificates[tokenId] = Certificate({
            studentName: studentName,
            eventName: eventName,
            issueDate: issueDate,
            timestamp: block.timestamp,
            isValid: true
        });

        _studentCertificates[recipient].push(tokenId);

        emit CertificateMinted(tokenId, recipient, studentName, eventName, metadataURI);

        return tokenId;
    }

    /**
     * @dev Batch mint certificates to multiple recipients
     * @param recipients Array of recipient addresses
     * @param studentNames Array of student names
     * @param eventNames Array of event names
     * @param issueDates Array of issue dates
     * @param metadataURIs Array of metadata URIs
     */
    function batchMintCertificates(
        address[] memory recipients,
        string[] memory studentNames,
        string[] memory eventNames,
        string[] memory issueDates,
        string[] memory metadataURIs
    ) public onlyOwner returns (uint256[] memory) {
        require(
            recipients.length == studentNames.length &&
            recipients.length == eventNames.length &&
            recipients.length == issueDates.length &&
            recipients.length == metadataURIs.length,
            "Array lengths must match"
        );

        uint256[] memory tokenIds = new uint256[](recipients.length);

        for (uint256 i = 0; i < recipients.length; i++) {
            tokenIds[i] = mintCertificate(
                recipients[i],
                studentNames[i],
                eventNames[i],
                issueDates[i],
                metadataURIs[i]
            );
        }

        return tokenIds;
    }

    /**
     * @dev Revoke a certificate (mark as invalid)
     * @param tokenId Token ID to revoke
     */
    function revokeCertificate(uint256 tokenId) public onlyOwner {
        require(_ownerOf(tokenId) != address(0), "Certificate does not exist");
        certificates[tokenId].isValid = false;
        emit CertificateRevoked(tokenId);
    }

    /**
     * @dev Restore a revoked certificate
     * @param tokenId Token ID to restore
     */
    function restoreCertificate(uint256 tokenId) public onlyOwner {
        require(_ownerOf(tokenId) != address(0), "Certificate does not exist");
        certificates[tokenId].isValid = true;
        emit CertificateRestored(tokenId);
    }

    /**
     * @dev Get all certificate token IDs for a student
     * @param student Address of the student
     */
    function getStudentCertificates(address student) public view returns (uint256[] memory) {
        return _studentCertificates[student];
    }

    /**
     * @dev Get certificate details
     * @param tokenId Token ID to query
     */
    function getCertificateDetails(uint256 tokenId) public view returns (
        string memory studentName,
        string memory eventName,
        string memory issueDate,
        uint256 timestamp,
        bool isValid
    ) {
        Certificate memory cert = certificates[tokenId];
        return (
            cert.studentName,
            cert.eventName,
            cert.issueDate,
            cert.timestamp,
            cert.isValid
        );
    }

    /**
     * @dev Verify if a certificate is valid
     * @param tokenId Token ID to verify
     */
    function verifyCertificate(uint256 tokenId) public view returns (bool) {
        require(_ownerOf(tokenId) != address(0), "Certificate does not exist");
        return certificates[tokenId].isValid;
    }

    /**
     * @dev Get total number of certificates minted
     */
    function totalSupply() public view returns (uint256) {
        return _tokenIdCounter.current() - 1;
    }

    // Override required functions
    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
