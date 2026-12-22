export const name = "RoVault";
export const roles = ["Ana · compradora", "Bruno · vendedor", "Lia · mediação"];
export const fields = {
  item: { type: "string", maxLength: 60 },
  amount: {
    type: "integer",
    minimum: 100,
    maximum: 1000000,
    description: "Preço em centavos",
  },
};
export const example = {
  action: "create",
  role: roles[0],
  rev: 0,
  item: "Pacote de ícones",
  amount: 12000,
};
export const flows = {
  create: [0, "Início", "Convite", "Criar negociação"],
  accept: [1, "Convite", "Aceita", "Aceitar convite"],
  pay: [0, "Aceita", "Em custódia", "Simular Pix"],
  deliver: [1, "Em custódia", "Entregue", "Marcar como entregue"],
  confirm: [0, "Entregue", "Concluída", "Confirmar recebimento"],
  dispute: [0, "Entregue", "Em disputa", "Abrir disputa"],
  refund: [2, "Em disputa", "Reembolsada", "Reembolsar Ana"],
  release: [2, "Em disputa", "Concluída", "Liberar para Bruno"],
} as const;
export const actions = Object.keys(flows);
export function initial() {
  return {
    status: "Início",
    item: "",
    amount: 0,
    held: 0,
    seller: 0,
    buyer: 50000,
    history: [] as string[],
  };
}
export function apply(
  current: ReturnType<typeof initial>,
  cmd: { action: string; role: string; item?: string; amount?: number },
) {
  if (!Object.hasOwn(flows, cmd.action)) throw Error("Ação desconhecida");
  const [actor, from, to, label] = flows[cmd.action as keyof typeof flows];
  if (roles[actor] !== cmd.role || current.status !== from)
    throw Error("Perfil ou etapa inválida");
  const s = structuredClone(current);
  if (cmd.action === "create") {
    if (
      typeof cmd.item !== "string" ||
      !cmd.item.trim() ||
      cmd.item.length > 60 ||
      !cmd.amount ||
      !Number.isSafeInteger(cmd.amount) ||
      cmd.amount < 100 ||
      cmd.amount > s.buyer
    )
      throw Error("Informe um item e um preço entre R$ 1 e R$ 500.");
    s.amount = cmd.amount;
    s.item = cmd.item.trim();
  }
  if (cmd.action === "pay") {
    s.buyer -= s.amount;
    s.held = s.amount;
  }
  if (to === "Concluída") {
    s.seller += s.held;
    s.held = 0;
  }
  if (to === "Reembolsada") {
    s.buyer += s.held;
    s.held = 0;
  }
  s.status = to;
  s.history.push(cmd.role.split(" ")[0] + " • " + label);
  return s;
}
