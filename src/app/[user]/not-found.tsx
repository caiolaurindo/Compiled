import { Problem } from "./Problem";

export default function NotFound() {
  return <Problem title="Esse usuário não existe." body="Confira se o nome está igual ao do perfil, sem o @." />;
}
