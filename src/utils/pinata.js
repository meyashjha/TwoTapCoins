export const uploadMetadataToPinata = async (metadata) => {
  try {
    const JWT = import.meta.env.VITE_PINATA_JWT;
    
    if (!JWT) {
      throw new Error("PINATA_JWT not found in environment variables");
    }

    const response = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${JWT}`
      },
      body: JSON.stringify({
        pinataContent: metadata,
        pinataMetadata: {
          name: `${metadata.name}-metadata.json`
        }
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Pinata upload failed: ${error.error || response.statusText}`);
    }

    const data = await response.json();
    const ipfsHash = data.IpfsHash;
    
    // Return both gateway URL and ipfs:// URI
    return {
      ipfsHash,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${ipfsHash}`,
      ipfsUri: `ipfs://${ipfsHash}`
    };

  } catch (error) {
    console.error("Pinata upload error:", error);
    throw error;
  }
};

export const uploadImageToPinata = async (file) => {
  try {
    const JWT = import.meta.env.VITE_PINATA_JWT;
    
    if (!JWT) {
      throw new Error("PINATA_JWT not found in environment variables");
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("pinataMetadata", JSON.stringify({
      name: file.name
    }));

    const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${JWT}`
      },
      body: formData
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Pinata image upload failed: ${error.error || response.statusText}`);
    }

    const data = await response.json();
    const ipfsHash = data.IpfsHash;
    
    return {
      ipfsHash,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${ipfsHash}`,
      ipfsUri: `ipfs://${ipfsHash}`
    };

  } catch (error) {
    console.error("Pinata image upload error:", error);
    throw error;
  }
};
