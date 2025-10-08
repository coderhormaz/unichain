// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title DegreeCertificateNFT
 * @dev NFT Contract for Academic Degree Certificates
 * @notice Separate collection for university degree certificates
 */
contract DegreeCertificateNFT is ERC721, ERC721URIStorage, Ownable {
    uint256 private _tokenIdCounter;

    // Degree certificate structure
    struct DegreeCertificate {
        string studentName;
        string degreeProgram;
        string specialization;
        uint256 graduationYear;
        string gpa;
        string issueDate;
        uint256 timestamp;
    }

    // Mapping from token ID to degree certificate
    mapping(uint256 => DegreeCertificate) public degreeCertificates;

    // Events
    event DegreeCertificateMinted(
        uint256 indexed tokenId,
        address indexed recipient,
        string studentName,
        string degreeProgram,
        string specialization,
        uint256 graduationYear
    );

    constructor() ERC721("University Degree Certificate", "UDC") Ownable(msg.sender) {}

    /**
     * @dev Mint a new degree certificate NFT
     * @param recipient Address to receive the NFT
     * @param studentName Name of the graduate
     * @param degreeProgram The degree program completed
     * @param specialization Area of specialization
     * @param graduationYear Year of graduation
     * @param gpa Grade Point Average
     * @param issueDate Date of certificate issuance
     * @param metadataURI IPFS URI containing certificate metadata
     * @return tokenId The ID of the newly minted token
     */
    function mintDegreeCertificate(
        address recipient,
        string memory studentName,
        string memory degreeProgram,
        string memory specialization,
        uint256 graduationYear,
        string memory gpa,
        string memory issueDate,
        string memory metadataURI
    ) public onlyOwner returns (uint256) {
        _tokenIdCounter++;
        uint256 tokenId = _tokenIdCounter;

        _safeMint(recipient, tokenId);
        _setTokenURI(tokenId, metadataURI);

        // Store degree certificate data
        degreeCertificates[tokenId] = DegreeCertificate({
            studentName: studentName,
            degreeProgram: degreeProgram,
            specialization: specialization,
            graduationYear: graduationYear,
            gpa: gpa,
            issueDate: issueDate,
            timestamp: block.timestamp
        });

        emit DegreeCertificateMinted(
            tokenId,
            recipient,
            studentName,
            degreeProgram,
            specialization,
            graduationYear
        );

        return tokenId;
    }

    /**
     * @dev Get degree certificate details
     */
    function getDegreeCertificate(uint256 tokenId)
        public
        view
        returns (
            string memory studentName,
            string memory degreeProgram,
            string memory specialization,
            uint256 graduationYear,
            string memory gpa,
            string memory issueDate,
            uint256 timestamp
        )
    {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        DegreeCertificate memory cert = degreeCertificates[tokenId];
        return (
            cert.studentName,
            cert.degreeProgram,
            cert.specialization,
            cert.graduationYear,
            cert.gpa,
            cert.issueDate,
            cert.timestamp
        );
    }

    /**
     * @dev Get total number of degrees minted
     */
    function totalSupply() public view returns (uint256) {
        return _tokenIdCounter;
    }

    /**
     * @dev Batch mint multiple degree certificates
     */
    function batchMintDegreeCertificates(
        address[] memory recipients,
        string[] memory studentNames,
        string[] memory degreePrograms,
        string[] memory specializations,
        uint256[] memory graduationYears,
        string[] memory gpas,
        string[] memory issueDates,
        string[] memory metadataURIs
    ) public onlyOwner returns (uint256[] memory) {
        require(
            recipients.length == studentNames.length &&
            studentNames.length == degreePrograms.length &&
            degreePrograms.length == metadataURIs.length,
            "Array lengths must match"
        );

        uint256[] memory tokenIds = new uint256[](recipients.length);

        for (uint256 i = 0; i < recipients.length; i++) {
            tokenIds[i] = mintDegreeCertificate(
                recipients[i],
                studentNames[i],
                degreePrograms[i],
                specializations[i],
                graduationYears[i],
                gpas[i],
                issueDates[i],
                metadataURIs[i]
            );
        }

        return tokenIds;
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
