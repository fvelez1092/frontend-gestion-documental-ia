export type Role = "admin" | "user";

export type ApiSuccess<T> = { status: "success"; data: T };

export type AuthSession = {
  username: string;
  role: Role;
};

export type LoginResponse = ApiSuccess<{
  auth: { access_token: string; role: Role };
}>;

export type DocumentItem = {
  filename: string;
  modified_at?: number | string;
};

export type DocumentListData = {
  documents: DocumentItem[];
  page: number;
  per_page: number;
  total: number;
};

export type DocumentStats = {
  documents: number;
  indexed_chunks: number;
  total_size_bytes: number;
  embedding_model: string;
  collection_name: string;
};
