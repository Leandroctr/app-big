# A4.9.1 — Proposta para aprovação separada

Nenhuma migration foi criada ou aplicada. Manter o bloqueio HTTP 409 no BigPix até nova revisão. O schema versionado tem chave primária por operação, índices comuns e escopos anuláveis. Um SELECT seguido de INSERT admite corrida entre instâncias.

## Reserva coletiva

1. Revisar o impacto no banco compartilhado e em todos os escritores antes de qualquer DDL. Inventariar por escopo os registros abertos, duplicados, sem tenant ou sem App ID, inclusive legados. Impedir ativação se houver ambiguidade. Exigir tenant e App ID canônicos e não vazios na reserva. Validar a correspondência com settings e impedir gravações alternativas fora desse contrato.
2. Proposta de índice único parcial em `public.push_campaigns`, sobre `(tenant_domain, onesignal_app_id)`, com predicado `target_type = 'all' AND status = 'created'`. Exigir também constraint de escopo válido para essas linhas. Como o banco é compartilhado, submeter a abrangência da migration à aprovação dos responsáveis pelas marcas antes de qualquer aplicação.
3. Após comprovar as garantias em ambiente isolado, reservar com um único INSERT em estado `created`. Conflito de UUID ou de escopo deve devolver 409 sem despacho. Falha ou resultado incerto do INSERT deve bloquear. A reserva confirmada precede a chamada única com o UUID da operação. Outra marca, outro App ID e testes individuais ficam fora da disputa pela mesma chave.
4. Finalizar com atualização condicional por operação, tenant, App ID e estado aberto. Aceite confirmado vai para `sent`, recusa definitiva para `failed`. Timeout, HTTP 5xx, retorno ambíguo ou ausência de confirmação da gravação exigem conferência. Nunca excluir a reserva ou liberar por idade. O índice protege operações abertas enquanto o estado persistido for `created`. Caso seja necessário bloquear também após uma gravação concluída com resposta perdida, usar uma reserva separada com confirmação transacional explícita.
5. Para reconciliar, confirmar término da execução, cruzar auditoria e evidência do provedor, registrar responsável, decisão e evidência e só então encerrar a reserva no escopo exato. Sem prova conclusiva, manter aberta. Nenhum reenvio automático.

Antes de habilitar, validar concorrência em conexões independentes, falhas de gravação, isolamento entre escopos e reconciliação. Exigir nova autorização de liberação. A suíte atual testa a recusa preventiva em código, sem executar o índice proposto.
