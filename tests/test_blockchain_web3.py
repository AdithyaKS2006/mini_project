import pytest
from unittest.mock import patch, MagicMock
from apps.blockchain.web3_utils import submit_anchor_hash_tx

@patch('apps.blockchain.web3_utils.PRIVATE_KEY', '0x1234567890123456789012345678901234567890123456789012345678901234')
@patch('apps.blockchain.web3_utils.CONTRACT_ADDRESS', '0x1111111111111111111111111111111111111111')
@patch('apps.blockchain.web3_utils.get_web3_instance')
def test_submit_anchor_hash_tx_success(mock_get_web3):
    mock_w3 = MagicMock()
    mock_w3.is_connected.return_value = True
    mock_w3.eth.account.from_key.return_value.address = '0x2222222222222222222222222222222222222222'
    mock_w3.eth.get_transaction_count.return_value = 1
    mock_w3.eth.gas_price = 1000000000
    mock_w3.to_checksum_address.return_value = '0x1111111111111111111111111111111111111111'
    
    mock_contract = MagicMock()
    mock_w3.eth.contract.return_value = mock_contract
    
    mock_tx = MagicMock()
    mock_contract.functions.anchorHash.return_value.build_transaction.return_value = mock_tx
    
    mock_signed_tx = MagicMock()
    mock_signed_tx.rawTransaction = b'fake_raw_tx'
    mock_w3.eth.account.sign_transaction.return_value = mock_signed_tx
    
    mock_w3.eth.send_raw_transaction.return_value = b'fake_tx_hash'
    mock_w3.to_hex.return_value = '0xfake_tx_hash'
    
    mock_get_web3.return_value = mock_w3
    
    tx_hash = submit_anchor_hash_tx('test_hash')
    
    assert tx_hash == '0xfake_tx_hash'
    mock_w3.eth.send_raw_transaction.assert_called_once_with(b'fake_raw_tx')


@patch('apps.blockchain.web3_utils.PRIVATE_KEY', '0x1234567890123456789012345678901234567890123456789012345678901234')
@patch('apps.blockchain.web3_utils.CONTRACT_ADDRESS', '0x1111111111111111111111111111111111111111')
@patch('apps.blockchain.web3_utils.get_web3_instance')
def test_submit_anchor_hash_tx_connection_failed(mock_get_web3):
    mock_w3 = MagicMock()
    mock_w3.is_connected.return_value = False
    mock_get_web3.return_value = mock_w3
    
    tx_hash = submit_anchor_hash_tx('test_hash')
    assert tx_hash == ''


def test_submit_anchor_hash_tx_unconfigured():
    tx_hash = submit_anchor_hash_tx('test_hash')
    assert tx_hash.startswith('0x')
    assert len(tx_hash) > 20
