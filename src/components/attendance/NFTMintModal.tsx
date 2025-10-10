'use client';

import React from 'react';

interface NFTMintModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NFTMintModal({ isOpen, onClose }: NFTMintModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h2 className="text-xl font-bold mb-4">NFT Mint Modal</h2>
        <p className="text-gray-600 mb-4">This feature is not yet implemented.</p>
        <button
          onClick={onClose}
          className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Close
        </button>
      </div>
    </div>
  );
}
