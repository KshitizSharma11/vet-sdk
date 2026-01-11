export const getSessionId = () => {
  let id = localStorage.getItem('vet_chat_session_id');
  if (!id) {
    id = 'sess_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('vet_chat_session_id', id);
  }
  return id;
};
