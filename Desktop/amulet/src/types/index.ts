export interface AmuletAnalysisResult {
  is_amulet: boolean;
  amulet_name: string;
  temple: string;
  creation_year: string;
  material: string;
  virtues: string;
  history: string;
  price_range: string;
  confidence: number;
  alternative_amulets: string[];
  explanation: string;
}

export interface AmuletHistoryItem {
  id: string;
  timestamp: number;
  imageUrl: string; // Base64 or Blob URL stored locally
  result: AmuletAnalysisResult;
}
