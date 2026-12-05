export interface ChatEmitter {
  emit: (event: string, payload: unknown) => void;
  to: (room: string) => {
    emit: (event: string, payload: unknown) => void;
  };
}
