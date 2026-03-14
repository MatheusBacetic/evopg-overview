/*
 * Snippet público derivado do bootstrap do EvoPG.
 *
 * O objetivo aqui não é mostrar o sistema inteiro, e sim como eu organizo:
 * 1. inicialização do cliente Supabase
 * 2. validação de acesso de empresa
 * 3. cache curto em localStorage para evitar chamadas repetidas
 * 4. fallback entre RPC e Edge Function
 *
 * Observação: as URLs, chaves e nomes reais de funções foram omitidos.
 */

function createSupabaseAccessGateway(config) {
    const {
        supabaseUrl,
        supabaseAnonKey,
        accessFunctionNames = []
    } = config;

    if (!globalThis.supabase?.createClient) {
        throw new Error("Supabase SDK não carregado.");
    }
    if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error("Configuração de Supabase incompleta.");
    }

    const client = globalThis.supabase.createClient(supabaseUrl, supabaseAnonKey);
    const CACHE_KEY = "evopg_company_access_cache";
    const CACHE_TTL_MS = 60_000;

    function normalizeAccessPayload(payload) {
        if (typeof payload === "boolean") {
            return {
                allowed: payload,
                status: payload ? "em_dia" : "bloqueado",
                message: payload ? "" : "Acesso bloqueado para esta empresa."
            };
        }

        return {
            allowed: Boolean(payload?.allowed ?? payload?.ok),
            status: String(payload?.status || "erro_validacao").toLowerCase(),
            message: String(payload?.message || "")
        };
    }

    function readCache(companyId) {
        try {
            const raw = localStorage.getItem(CACHE_KEY);
            if (!raw) return null;

            const cache = JSON.parse(raw);
            const isExpired = (Date.now() - Number(cache.checkedAt || 0)) > CACHE_TTL_MS;
            const sameCompany = String(cache.companyId) === String(companyId);

            return !isExpired && sameCompany ? cache : null;
        } catch (_) {
            return null;
        }
    }

    function writeCache(companyId, result) {
        try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({
                companyId: String(companyId),
                checkedAt: Date.now(),
                allowed: Boolean(result.allowed),
                status: String(result.status || ""),
                message: String(result.message || "")
            }));
        } catch (_) {}
    }

    async function checkViaRpc(companyId) {
        const args = [{ p_company_id: companyId }, { company_id: companyId }];
        let lastError = null;

        for (const payload of args) {
            const { data, error } = await client.rpc("company_access_allowed", payload);
            if (!error) return normalizeAccessPayload(data);
            lastError = error;
        }

        throw lastError || new Error("Falha ao validar acesso por RPC.");
    }

    async function checkViaEdgeFunction(companyId) {
        let lastError = null;

        for (const fnName of accessFunctionNames) {
            const { data, error } = await client.functions.invoke(fnName, {
                body: {
                    action: "check_company_access",
                    company_id: companyId
                }
            });

            if (!error) return normalizeAccessPayload(data);
            lastError = error;
        }

        throw lastError || new Error("Falha ao validar acesso por Edge Function.");
    }

    async function ensureCompanyAccess(companyId, options = {}) {
        const { force = false } = options;

        if (!force) {
            const cached = readCache(companyId);
            if (cached) return cached;
        }

        let result;
        try {
            result = await checkViaRpc(companyId);
        } catch (_) {
            result = await checkViaEdgeFunction(companyId);
        }

        writeCache(companyId, result);
        return result;
    }

    return {
        client,
        ensureCompanyAccess,
        clearCache() {
            localStorage.removeItem(CACHE_KEY);
        }
    };
}

/*
 * Exemplo de uso:
 *
 * const gateway = createSupabaseAccessGateway({
 *   supabaseUrl: window.ENV.SUPABASE_URL,
 *   supabaseAnonKey: window.ENV.SUPABASE_ANON_KEY,
 *   accessFunctionNames: ["check-company-access"]
 * });
 *
 * const access = await gateway.ensureCompanyAccess(123);
 * if (!access.allowed) {
 *   console.warn(access.message);
 * }
 */
