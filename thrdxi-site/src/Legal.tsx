import type { ReactNode } from "react";
import { ATUALIZADO_EM, EMAIL_CONTATO, LINK_CONTATO } from "./content";

// Páginas de Política de Privacidade (#/privacidade) e Termos de Uso (#/termos).
// Texto-modelo: revise com um contador ou advogado antes de publicar.

function Pagina({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="aulas legal">
      <header className="aulas-topo">
        <a className="marca" href="#/">THRDXI<i /></a>
        <a className="cta mini" href={LINK_CONTATO}>Falar com a gente</a>
      </header>
      <section className="aulas-intro">
        <p className="rotulo">Atualizado em {ATUALIZADO_EM}</p>
        <h1>{titulo}</h1>
      </section>
      <div className="legal-texto">{children}</div>
      <p className="mini-txt">
        <a href="#/privacidade">Política de Privacidade</a> · <a href="#/termos">Termos de Uso</a> · <a href="#/">Voltar ao site</a>
      </p>
    </main>
  );
}

const Vendedor = () => (
  <>
    a THRDXI, pelo e-mail <a href={LINK_CONTATO}>{EMAIL_CONTATO}</a>
  </>
);

export function Privacidade() {
  return (
    <Pagina titulo="Política de Privacidade">
      <p>
        Esta política explica quais dados pessoais a THRDXI trata quando você visita o site, compra um curso ou fala com a gente, e como você
        exerce os seus direitos pela Lei Geral de Proteção de Dados (Lei 13.709/2018, a LGPD).
      </p>

      <h2>1. Quem cuida dos seus dados</h2>
      <p>
        O controlador dos dados é <Vendedor />. Esse e-mail é o canal do encarregado para qualquer pedido sobre os seus dados.
      </p>

      <h2>2. Quais dados tratamos</h2>
      <ul>
        <li>
          <b>Navegação no site:</b> o site não tem cadastro nem formulário e não grava cookies próprios. A hospedagem (Vercel) registra
          endereço IP, navegador, data e páginas acessadas para manter o site seguro e funcionando. As fontes do site são carregadas do
          Google Fonts, que recebe o seu endereço IP.
        </li>
        <li>
          <b>Compras:</b> o pagamento acontece no checkout da Kiwify, que coleta nome, e-mail, CPF, telefone e os dados de pagamento. A
          THRDXI não vê nem guarda os dados do seu cartão. Recebemos da Kiwify o necessário para liberar o acesso, dar suporte e cumprir
          obrigações fiscais: nome, e-mail, CPF, telefone, produto comprado, valor e situação do pagamento.
        </li>
        <li>
          <b>Contato:</b> quando você escreve para o nosso e-mail, tratamos o seu nome, o seu e-mail e o que você escrever.
        </li>
      </ul>

      <h2>3. Para que usamos e com qual base legal</h2>
      <ul>
        <li>Entregar o curso ou a assinatura, liberar a área de membros e responder dúvidas: execução do contrato (art. 7º, V).</li>
        <li>Emitir comprovantes e guardar registros exigidos por lei, como os fiscais e os de acesso do Marco Civil da Internet: cumprimento de obrigação legal (art. 7º, II).</li>
        <li>Proteger o site contra fraude e abuso: legítimo interesse (art. 7º, IX).</li>
        <li>Enviar novidades e ofertas por e-mail, só se você pedir: consentimento (art. 7º, I), que você pode retirar a qualquer momento.</li>
      </ul>

      <h2>4. Com quem compartilhamos</h2>
      <ul>
        <li><b>Kiwify:</b> processa os pagamentos e hospeda a área de membros, conforme a política de privacidade dela.</li>
        <li><b>Vercel:</b> hospeda o site. Os servidores podem ficar fora do Brasil, como nos Estados Unidos.</li>
        <li><b>Google:</b> entrega as fontes do site, também com servidores fora do Brasil.</li>
        <li><b>Autoridades:</b> só quando a lei ou uma ordem judicial exigir.</li>
      </ul>
      <p>Não vendemos nem alugamos dados pessoais. As transferências para fora do Brasil seguem o art. 33 da LGPD.</p>

      <h2>5. Cookies</h2>
      <p>
        Este site não usa cookies próprios, de anúncio ou de rastreamento. O checkout e a área de membros da Kiwify podem usar cookies
        próprios, explicados na política dela. Se um dia passarmos a usar cookies de análise ou de anúncio, vamos pedir o seu consentimento
        antes.
      </p>

      <h2>6. Por quanto tempo guardamos</h2>
      <p>
        Guardamos os dados de compra enquanto você tiver acesso ao curso e, depois disso, pelo prazo que a lei fiscal e o Código de Defesa do
        Consumidor exigem. Os registros de acesso ao site ficam guardados por 6 meses, como pede o Marco Civil da Internet. Mensagens de contato
        ficam guardadas enquanto forem úteis para o atendimento.
      </p>

      <h2>7. Seus direitos</h2>
      <p>
        Você pode pedir a qualquer momento: confirmação de que tratamos os seus dados, acesso a eles, correção, anonimização, bloqueio ou
        eliminação do que for desnecessário, portabilidade, a lista de com quem compartilhamos e a retirada do consentimento (art. 18 da LGPD).
        Basta escrever para <a href={LINK_CONTATO}>{EMAIL_CONTATO}</a>. Respondemos em até 15 dias. Você também pode reclamar na Autoridade
        Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>8. Segurança</h2>
      <p>
        O site usa conexão criptografada (HTTPS) e não guarda dados de pagamento. O acesso aos dados recebidos da Kiwify fica restrito a quem
        precisa deles para atender você.
      </p>

      <h2>9. Menores de idade</h2>
      <p>Os cursos são para maiores de 18 anos. Menores só podem comprar com a autorização e o acompanhamento de um responsável.</p>

      <h2>10. Mudanças nesta política</h2>
      <p>Quando esta política mudar, a data no topo da página será atualizada. Mudanças importantes também serão avisadas por e-mail a quem comprou.</p>
    </Pagina>
  );
}

export function Termos() {
  return (
    <Pagina titulo="Termos de Uso">
      <p>Estes termos valem para quem usa o site da THRDXI e para quem compra os cursos e a assinatura oferecidos aqui.</p>

      <h2>1. Quem vende</h2>
      <p>
        Os cursos são vendidos pela THRDXI. O contato é pelo e-mail <a href={LINK_CONTATO}>{EMAIL_CONTATO}</a>.
      </p>

      <h2>2. O que vendemos</h2>
      <p>
        Cursos online e a assinatura THRDXI Acesso Total, entregues na área de membros da Kiwify. O acesso chega no e-mail usado na compra,
        logo depois da confirmação do pagamento. Serviços sob medida, como automações e sites, têm orçamento e contrato próprios.
      </p>

      <h2>3. Preços e pagamento</h2>
      <p>
        Os preços estão no site e no checkout, em reais. O pagamento é feito pela Kiwify, por cartão, Pix, boleto ou Apple Pay. Promoções
        valem pelo período anunciado. Se houver diferença entre o preço do site e o do checkout, vale o menor.
      </p>

      <h2>4. Direito de arrependimento</h2>
      <p>
        Você pode desistir da compra em até 7 dias depois dela, sem precisar dar motivo, e recebe o valor pago de volta (art. 49 do Código de
        Defesa do Consumidor). Peça o reembolso pela Kiwify ou pelo e-mail <a href={LINK_CONTATO}>{EMAIL_CONTATO}</a>.
      </p>

      <h2>5. Assinatura</h2>
      <p>
        A assinatura renova sozinha, todo mês ou todo ano, conforme o plano escolhido, até você cancelar. Você pode cancelar a qualquer
        momento pela Kiwify. O acesso continua até o fim do período já pago, e não há cobrança depois do cancelamento.
      </p>

      <h2>6. Uso do conteúdo</h2>
      <p>
        O acesso é pessoal e intransferível. Não é permitido compartilhar o login, copiar, gravar, revender ou publicar as aulas e os
        materiais, no todo ou em parte. Se isso acontecer, o acesso pode ser suspenso, sem prejuízo das medidas da Lei de Direitos Autorais
        (Lei 9.610/1998).
      </p>

      <h2>7. Resultados e ferramentas de terceiros</h2>
      <p>
        Os cursos ensinam métodos e ferramentas, mas o resultado depende da aplicação de cada pessoa, e não prometemos ganhos financeiros.
        Ferramentas como Claude, ChatGPT, Figma e Seedance são de outras empresas e podem mudar telas, preços e regras sem aviso.
      </p>

      <h2>8. Disponibilidade</h2>
      <p>
        Trabalhamos para manter o site e a área de membros no ar, mas eles podem ficar fora por manutenção ou por falhas dos serviços que
        usamos. Se você perder acesso a um conteúdo pago, fale com a gente para resolver.
      </p>

      <h2>9. Privacidade</h2>
      <p>
        O tratamento dos seus dados segue a nossa <a href="#/privacidade">Política de Privacidade</a>.
      </p>

      <h2>10. Lei e foro</h2>
      <p>
        Estes termos seguem a lei brasileira. Qualquer disputa pode ser levada ao foro da cidade onde você mora, como garante o Código de
        Defesa do Consumidor.
      </p>
    </Pagina>
  );
}
