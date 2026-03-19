const KUBO_API = "http://localhost:5001";

export async function uploadFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${KUBO_API}/api/v0/add`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`IPFS upload failed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.Hash;
}

export interface SculptureMetadata {
  name: string;
  description: string;
  imageCID: string;
  artist: string;
  serialNumber: string;
}

export async function uploadMetadata(metadata: SculptureMetadata): Promise<string> {
  const json = {
    name: metadata.name,
    description: metadata.description,
    image: `http://localhost:8080/ipfs/${metadata.imageCID}`,
    attributes: [
      { trait_type: "Artist", value: metadata.artist },
      { trait_type: "Serial Number", value: metadata.serialNumber },
    ],
  };

  const blob = new Blob([JSON.stringify(json)], { type: "application/json" });
  const file = new File([blob], "metadata.json");
  return uploadFile(file);
}
