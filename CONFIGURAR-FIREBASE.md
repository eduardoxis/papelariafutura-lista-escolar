# Firebase próprio

Este projeto não está ligado ao Firebase da Papelaria Futura. A conexão fica desativada até receber as credenciais do Firebase novo.

1. Crie um projeto Firebase separado para `papelariafutura-lista-escolar`.
2. Habilite Authentication por e-mail e senha e crie o Firestore.
3. Cadastre um aplicativo Web. No arquivo `js/firebase-config.js`, substitua somente os valores do objeto `firebaseConfig` pelos dados exibidos na opção **Config** do app Web. Mantenha os imports CDN no início do arquivo; não cole o trecho npm que usa `from "firebase/app"`.
4. Publique `firebase/firestore.rules` e `firebase/firestore.indexes.json` no projeto novo.
5. Crie a primeira conta no Authentication e o documento `usuarios/{uid}` no Firestore com `nome` e `roles: ["admin"]`.

Até preencher a configuração, o sistema mostra este aviso e não faz chamadas ao Firebase original.
