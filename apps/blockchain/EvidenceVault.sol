// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title EvidenceVault
 * @dev Anchors SHA-256 hashes of digital evidence to the blockchain
 * to provide cryptographic proof of existence and chain of custody.
 */
contract EvidenceVault {
    struct EvidenceRecord {
        uint256 timestamp;
        address anchorer;
        bool exists;
    }

    // Maps a SHA-256 hash string to its anchoring record
    mapping(string => EvidenceRecord) public anchoredHashes;

    event EvidenceAnchored(string indexed sha256Hash, address indexed anchorer, uint256 timestamp);

    /**
     * @dev Anchors a new SHA-256 hash
     * @param sha256Hash The hash of the PCAP, file, or IoC
     */
    function anchorHash(string memory sha256Hash) public {
        require(!anchoredHashes[sha256Hash].exists, "Evidence already anchored");

        anchoredHashes[sha256Hash] = EvidenceRecord({
            timestamp: block.timestamp,
            anchorer: msg.sender,
            exists: true
        });

        emit EvidenceAnchored(sha256Hash, msg.sender, block.timestamp);
    }
    
    /**
     * @dev Verify if a hash is anchored
     * @param sha256Hash The hash to verify
     * @return bool True if anchored, uint256 The timestamp, address The original anchorer
     */
    function verifyHash(string memory sha256Hash) public view returns (bool, uint256, address) {
        EvidenceRecord memory record = anchoredHashes[sha256Hash];
        return (record.exists, record.timestamp, record.anchorer);
    }
}
