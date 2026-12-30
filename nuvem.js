/* Nuvem do caderno: login do Google e Firestore.
   Cadernos em data/users/<uid>/nb_<id>, páginas em .../pages/<pagina>,
   fotos em imagens/<uid>/fotos/<id>, partidas em pedaços. */
window.Nuvem = {
  abrir(cfg) {
    const app = FB.initializeApp(cfg);
    const auth = FB.initializeAuth(app, {
      persistence: [FB.indexedDBLocalPersistence, FB.browserLocalPersistence],
      popupRedirectResolver: FB.browserPopupRedirectResolver
    });
    const db = FB.getFirestore(app);
    if (cfg.emulador) { /* só nos testes */
      FB.connectAuthEmulator(auth, cfg.emulador.auth, { disableWarnings: true });
      FB.connectFirestoreEmulator(db, '127.0.0.1', cfg.emulador.firestore);
    }
    const erro = (code, message) => Object.assign(new Error(message), { code });
    const limite = p => {
      let t;
      return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(erro('unavailable', 'demorou demais')), 20000); })])
        .finally(() => clearTimeout(t));
    };
    /* Transação em vez de set(): sem conexão ela falha na hora, em vez de ficar numa fila invisível. */
    const transacao = async fn => {
      if (!navigator.onLine) throw erro('unavailable', 'sem conexão');
      return limite(FB.runTransaction(db, fn));
    };
    const lista = path => {
      const ref = FB.collection(db, path);
      return {
        ler: () => limite(FB.getDocsFromServer(ref)),
        /* includeMetadataChanges avisa quando a resposta passou a ser do servidor, mesmo sem documentos */
        ouvir: (ok, no) => FB.onSnapshot(ref, { includeMetadataChanges: true }, ok, no),
        /* docs: [[id, dados], ...]; o primeiro é o principal. Falha com 'conflict' se a nuvem tiver
           versão mais nova que `base` e que não tenha saído deste aparelho (`sent`). */
        gravar: (docs, base, sent) => transacao(async tx => {
          const v = (await tx.get(FB.doc(db, path, docs[0][0]))).data();
          if (v && v.u > base && !sent.includes(v.u)) throw erro('conflict', 'a nuvem tem versão mais nova');
          for (const [id, d] of docs) tx.set(FB.doc(db, path, id), d);
        })
      };
    };
    const PARTE = 900000; /* o limite do Firestore é 1 MiB por documento */
    return {
      aoTrocar: fn => FB.onAuthStateChanged(auth, u => fn(u && { id: u.uid, email: u.email || '' })),
      entrar: () => cfg.emulador
        ? FB.signInWithCredential(auth, FB.GoogleAuthProvider.credential(JSON.stringify(cfg.emulador.pessoa)))
        : FB.signInWithPopup(auth, new FB.GoogleAuthProvider()),
      sair: () => FB.signOut(auth),
      banco(uid) {
        const livros = 'data/users/' + uid, fotos = 'imagens/' + uid + '/fotos';
        return {
          livros: lista(livros),
          paginas: id => lista(livros + '/nb_' + id + '/pages'),
          fotos: {
            async enviar(id, blob) {
              const b = new Uint8Array(await blob.arrayBuffer()), n = Math.ceil(b.length / PARTE) || 1;
              const parte = i => FB.Bytes.fromUint8Array(b.slice(i * PARTE, (i + 1) * PARTE));
              await transacao(async tx => {
                if ((await tx.get(FB.doc(db, fotos, id))).exists()) return;
                for (let i = 1; i < n; i++) tx.set(FB.doc(db, fotos, id + '~' + i), { b: parte(i) });
                tx.set(FB.doc(db, fotos, id), { n, tipo: blob.type, b: parte(0) });
              });
            },
            async baixar(id) {
              const ler = async x => (await limite(FB.getDocFromServer(FB.doc(db, fotos, x)))).data();
              const v = await ler(id);
              if (!v) return null;
              const resto = await Promise.all(Array.from({ length: v.n - 1 }, (_, i) => ler(id + '~' + (i + 1))));
              return new Blob([v, ...resto].map(p => p.b.toUint8Array()), { type: v.tipo });
            }
          }
        };
      }
    };
  }
};
