if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch((erro) => {
      console.error('Falha ao registrar service worker:', erro);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const tabButtons = document.querySelectorAll('.tab-button');
  const tabPanels = {
    lancar: document.getElementById('tab-lancar'),
    historico: document.getElementById('tab-historico'),
  };

  const form = document.getElementById('form-lancamento');
  const inputData = document.getElementById('data');
  const btnSalvar = form.querySelector('.btn-salvar');
  const textoBtnSalvar = btnSalvar.textContent;
  const listaHistorico = document.getElementById('lista-historico');
  const historicoVazio = document.getElementById('historico-vazio');

  let idEmEdicao = null;

  function preencherDataHoje() {
    const hoje = new Date();
    const offset = hoje.getTimezoneOffset();
    const local = new Date(hoje.getTime() - offset * 60 * 1000);
    inputData.value = local.toISOString().split('T')[0];
  }

  function formatarValor(valor) {
    return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatarData(dataIso) {
    const [ano, mes, dia] = dataIso.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  function entrarEmEdicao(gasto) {
    document.querySelector('[data-tab="lancar"]').click();

    document.getElementById('valor').value = gasto.valor;
    const radio = document.querySelector(`input[name="categoria"][value="${gasto.categoria}"]`);
    if (radio) radio.checked = true;
    document.getElementById('descricao').value = gasto.descricao;
    inputData.value = gasto.data;

    idEmEdicao = gasto.id;
    btnSalvar.textContent = 'Atualizar';
  }

  async function confirmarExclusao(id) {
    if (!confirm('Excluir este lançamento?')) return;
    await excluirGasto(id);
    renderHistorico();
  }

  async function renderHistorico() {
    const gastos = await listarGastos();
    gastos.sort((a, b) => {
      if (a.data !== b.data) return a.data < b.data ? 1 : -1;
      return b.id - a.id;
    });

    listaHistorico.innerHTML = '';

    gastos.forEach((gasto) => {
      const li = document.createElement('li');

      const linha1 = document.createElement('div');
      linha1.className = 'historico-linha1';
      const valorSpan = document.createElement('strong');
      valorSpan.textContent = formatarValor(gasto.valor);
      const dataSpan = document.createElement('span');
      dataSpan.textContent = formatarData(gasto.data);
      linha1.append(valorSpan, dataSpan);

      const linha2 = document.createElement('div');
      linha2.className = 'historico-linha2';
      linha2.textContent = gasto.categoria + (gasto.descricao ? ' · ' + gasto.descricao : '');

      const acoes = document.createElement('div');
      acoes.className = 'historico-acoes';

      const btnEditar = document.createElement('button');
      btnEditar.type = 'button';
      btnEditar.textContent = 'Editar';
      btnEditar.addEventListener('click', () => entrarEmEdicao(gasto));

      const btnExcluir = document.createElement('button');
      btnExcluir.type = 'button';
      btnExcluir.className = 'btn-excluir';
      btnExcluir.textContent = 'Excluir';
      btnExcluir.addEventListener('click', () => confirmarExclusao(gasto.id));

      acoes.append(btnEditar, btnExcluir);
      li.append(linha1, linha2, acoes);
      listaHistorico.appendChild(li);
    });

    historicoVazio.hidden = gastos.length > 0;
  }

  tabButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const alvo = button.dataset.tab;

      tabButtons.forEach((b) => b.setAttribute('aria-selected', b === button ? 'true' : 'false'));
      Object.entries(tabPanels).forEach(([nome, painel]) => {
        painel.hidden = nome !== alvo;
      });

      if (alvo === 'lancar') {
        idEmEdicao = null;
        btnSalvar.textContent = textoBtnSalvar;
      } else if (alvo === 'historico') {
        renderHistorico();
      }
    });
  });

  preencherDataHoje();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const emEdicao = idEmEdicao !== null;
    const formData = new FormData(form);
    const gasto = {
      valor: parseFloat(formData.get('valor')),
      categoria: formData.get('categoria'),
      descricao: formData.get('descricao') || '',
      data: formData.get('data'),
    };

    try {
      if (emEdicao) {
        gasto.id = idEmEdicao;
        await atualizarGasto(gasto);
      } else {
        await salvarGasto(gasto);
      }

      idEmEdicao = null;
      form.reset();
      preencherDataHoje();

      btnSalvar.textContent = emEdicao ? 'Atualizado!' : 'Salvo!';
      setTimeout(() => {
        btnSalvar.textContent = textoBtnSalvar;
      }, 1000);
    } catch (erro) {
      alert('Não foi possível salvar o gasto. Tente novamente.');
      console.error(erro);
    }
  });
});
