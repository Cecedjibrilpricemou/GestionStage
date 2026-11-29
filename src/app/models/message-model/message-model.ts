export interface MessageModel {
  id: number;
  nom: string;
  email: string;
  sujet: string;
  message: string;
  created_at: string;
  updated_at: string;

}
export interface MessageResponse {
  success: boolean;
  message: string;
  data: MessageModel[];
}

