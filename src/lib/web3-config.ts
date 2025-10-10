// Web3 Configuration
// This module provides Web3 configuration and utilities

export const CHAIN_ID = process.env.NEXT_PUBLIC_CHAIN_ID || '11155111'; // Sepolia testnet
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://sepolia.infura.io/v3/';
export const BLOCK_EXPLORER_URL = process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL || 'https://sepolia.etherscan.io';

export const CONTRACT_ADDRESSES = {
  CERTIFICATE_NFT: process.env.NEXT_PUBLIC_CERTIFICATE_NFT_ADDRESS,
  DEGREE_NFT: process.env.NEXT_PUBLIC_DEGREE_NFT_ADDRESS,
  EVENT_NFT: process.env.NEXT_PUBLIC_EVENT_NFT_ADDRESS,
  CERTIFICATE_COLLECTION: process.env.NEXT_PUBLIC_CERTIFICATE_COLLECTION_ADDRESS,
};

export interface NetworkConfig {
  chainId: string;
  chainName: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  rpcUrls: string[];
  blockExplorerUrls: string[];
}

export const SUPPORTED_NETWORKS: Record<string, NetworkConfig> = {
  '11155111': {
    chainId: '11155111',
    chainName: 'Sepolia Testnet',
    nativeCurrency: {
      name: 'Sepolia ETH',
      symbol: 'ETH',
      decimals: 18,
    },
    rpcUrls: ['https://sepolia.infura.io/v3/'],
    blockExplorerUrls: ['https://sepolia.etherscan.io'],
  },
};

export function getNetworkConfig(chainId: string): NetworkConfig | undefined {
  return SUPPORTED_NETWORKS[chainId];
}

export function isValidChainId(chainId: string): boolean {
  return chainId in SUPPORTED_NETWORKS;
}
