/*
 * Snippet público derivado dos módulos de cadastro do EvoPG.
 *
 * Este controller mostra como eu trato uma automação simples de formulário:
 * - sanitizo a entrada
 * - valido o tamanho antes da chamada externa
 * - sinalizo carregamento no campo
 * - preencho somente os campos que existem
 * - foco o próximo input útil para acelerar o cadastro
 */

function normalizeCep(value) {
    return String(value || "").replace(/\D/g, "").slice(0, 8);
}

async function fetchAddressByCep(cep) {
    const normalizedCep = normalizeCep(cep);
    if (normalizedCep.length !== 8) {
        return null;
    }

    const response = await fetch(`https://viacep.com.br/ws/${normalizedCep}/json/`);
    if (!response.ok) {
        throw new Error("Falha ao consultar ViaCEP.");
    }

    const data = await response.json();
    if (data.erro) {
        return null;
    }

    return {
        street: data.logradouro || "",
        district: data.bairro || "",
        city: data.localidade || "",
        state: data.uf || ""
    };
}

function fillAddressFields(fields, address) {
    if (!fields || !address) return;

    if (fields.street) fields.street.value = address.street;
    if (fields.district) fields.district.value = address.district;
    if (fields.city) fields.city.value = address.city;
    if (fields.state) fields.state.value = address.state;
}

function setupCepAutofill(config) {
    const { cepInput, fields, onNotFound, onError } = config;
    if (!cepInput) return;

    let requestId = 0;

    cepInput.addEventListener("input", async () => {
        const currentRequest = ++requestId;
        const cep = normalizeCep(cepInput.value);
        if (cep.length !== 8) return;

        if (fields?.street) {
            fields.street.value = "...";
        }

        try {
            const address = await fetchAddressByCep(cep);

            // Se o usuário digitou outro CEP enquanto esta chamada rodava,
            // ignoramos a resposta antiga para não sobrescrever o formulário.
            if (currentRequest !== requestId) return;

            if (!address) {
                if (fields?.street) fields.street.value = "";
                if (typeof onNotFound === "function") onNotFound();
                return;
            }

            fillAddressFields(fields, address);
            fields?.number?.focus?.();
        } catch (error) {
            if (currentRequest !== requestId) return;
            if (fields?.street) fields.street.value = "";
            if (typeof onError === "function") onError(error);
        }
    });
}

/*
 * Exemplo de uso:
 *
 * setupCepAutofill({
 *   cepInput: document.getElementById("cliente-cep"),
 *   fields: {
 *     street: document.getElementById("cliente-logradouro"),
 *     district: document.getElementById("cliente-bairro"),
 *     city: document.getElementById("cliente-cidade"),
 *     state: document.getElementById("cliente-estado"),
 *     number: document.getElementById("cliente-numero")
 *   },
 *   onNotFound: () => showToast("CEP não encontrado.", "warning"),
 *   onError: () => showToast("Erro ao buscar CEP.", "error")
 * });
 */
