// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CertificateVerification
 * @notice Reference contract whose public interface matches the ABI used by app.js.
 *         If you deployed your own version, replace this file with your source.
 *         Demo only: all stored data is publicly readable.
 */
contract CertificateVerification {
    struct Certificate {
        string studentName;
        string courseName;
        uint256 issueDate;
        address issuer;
        bool exists;
        bool revoked;
    }

    address public owner;
    uint256 public totalCertificates;
    mapping(bytes32 => Certificate) private certificates;

    event CertificateIssued(string certificateId, string studentName, string courseName, address issuer);
    event CertificateRevoked(string certificateId, address issuer);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only the owner can do this");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function isOwner(address account) external view returns (bool) {
        return account == owner;
    }

    function issueCertificate(
        string calldata certificateId,
        string calldata studentName,
        string calldata courseName,
        uint256 issueDate
    ) external onlyOwner {
        require(bytes(certificateId).length > 0, "Certificate ID cannot be empty");
        require(bytes(studentName).length > 0, "Student name cannot be empty");
        require(bytes(courseName).length > 0, "Course name cannot be empty");
        bytes32 key = keccak256(bytes(certificateId));
        require(!certificates[key].exists, "Certificate ID already exists");

        certificates[key] = Certificate(studentName, courseName, issueDate, msg.sender, true, false);
        totalCertificates += 1;
        emit CertificateIssued(certificateId, studentName, courseName, msg.sender);
    }

    function revokeCertificate(string calldata certificateId) external onlyOwner {
        bytes32 key = keccak256(bytes(certificateId));
        require(certificates[key].exists, "Certificate does not exist");
        require(!certificates[key].revoked, "Certificate already revoked");
        certificates[key].revoked = true;
        emit CertificateRevoked(certificateId, msg.sender);
    }

    function verifyCertificate(string calldata certificateId)
        external
        view
        returns (
            string memory studentName,
            string memory courseName,
            uint256 issueDate,
            address issuer,
            bool exists,
            bool revoked
        )
    {
        Certificate storage c = certificates[keccak256(bytes(certificateId))];
        return (c.studentName, c.courseName, c.issueDate, c.issuer, c.exists, c.revoked);
    }
}
