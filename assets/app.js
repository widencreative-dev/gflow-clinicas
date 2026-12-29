  (function(){
    var btn = document.getElementById('menuBtn');
    var nav = document.getElementById('mobileNav');
    btn.addEventListener('click', function(){
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click', function(){ nav.classList.remove('open'); btn.setAttribute('aria-expanded','false'); });
    });

    // Link ativo no cabeçalho conforme a seção visível
    var navLinks = document.querySelectorAll('nav.primary a');
    var spy = [].map.call(navLinks, function(a){
      var href = a.getAttribute('href') || '';
      return href.charAt(0) === '#' && href.length > 1 ? document.querySelector(href) : null;
    });
    function updateActive(){
      var y = window.scrollY + window.innerHeight * 0.35, cur = -1;
      spy.forEach(function(s, i){ if(s && s.offsetTop <= y) cur = i; });
      navLinks.forEach(function(a, i){ a.classList.toggle('is-active', i === cur); });
    }
    window.addEventListener('scroll', updateActive, { passive:true });
    updateActive();

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Scroll suave (Lenis). Desligado com prefers-reduced-motion.
    if(!reduced && window.Lenis){
      var lenis = new Lenis({
        lerp: 0.1,
        smoothWheel: true,
        anchors: { offset: -76 }
      });
      function raf(time){ lenis.raf(time); requestAnimationFrame(raf); }
      requestAnimationFrame(raf);
    }

    // Cards "Para quem é": o brilho da borda segue o mouse
    document.querySelectorAll('.bo-item').forEach(function(card){
      card.addEventListener('mousemove', function(e){
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        card.classList.add('is-hover');
      });
      card.addEventListener('mouseleave', function(){ card.classList.remove('is-hover'); });
    });

    // Contagem dos números ao entrar na tela (grupos marcados com data-count-group)
    function runCount(el){
      var to = parseFloat(el.getAttribute('data-count')), dur = 1800, t0 = null;
      function step(t){
        if(t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * e);
        if(p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if(!reduced && 'IntersectionObserver' in window){
      document.querySelectorAll('[data-count]').forEach(function(el){ el.textContent = '0'; });
      var cio = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting){
            cio.unobserve(entry.target);
            entry.target.querySelectorAll('[data-count]').forEach(runCount);
          }
        });
      }, { threshold: 0.5 });
      document.querySelectorAll('[data-count-group]').forEach(function(el){ cio.observe(el); });
    }

    var items = document.querySelectorAll('.reveal');
    if(!('IntersectionObserver' in window)){
      items.forEach(function(el){ el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting){
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
      items.forEach(function(el){ io.observe(el); });
    }

    // Depoimentos: setas rolam o trilho um card por vez
    var track = document.getElementById('testiTrack');
    if(track){
      function stepBy(dir){
        var card = track.querySelector('.testi-card');
        if(!card) return;
        var gap = parseFloat(getComputedStyle(track).columnGap) || 20;
        var w = card.getBoundingClientRect().width + gap;
        var max = track.scrollWidth - track.clientWidth - 2;
        // Nas pontas, volta ao outro extremo (mesmo comportamento do carrossel original)
        if(dir > 0 && track.scrollLeft >= max){ track.scrollTo({ left:0, behavior: reduced ? 'auto' : 'smooth' }); return; }
        if(dir < 0 && track.scrollLeft <= 2){ track.scrollTo({ left:max, behavior: reduced ? 'auto' : 'smooth' }); return; }
        track.scrollBy({ left: dir * w, behavior: reduced ? 'auto' : 'smooth' });
      }
      document.getElementById('testiPrev').addEventListener('click', function(){ stepBy(-1); });
      document.getElementById('testiNext').addEventListener('click', function(){ stepBy(1); });
    }
  })();

  // Formulario de lead do hero: sem webhook. Monta a mensagem com os campos
  // e abre o WhatsApp da Lucro Clinico (numero em data-whatsapp no <form>).
  (function(){
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var leadForm = document.getElementById('leadForm');
    if(leadForm){
      var leadSuccess = document.getElementById('leadFormSuccess');
      var leadWaLink = document.getElementById('leadFormWa');
      var waNumber = (leadForm.getAttribute('data-whatsapp') || '').replace(/\D/g, '');

      function field(name){ return (leadForm.elements[name].value || '').trim(); }

      function leadMessage(){
        return [
          'Olá! Quero agendar a sessão estratégica gratuita da Lucro Clínico.',
          '',
          '*Nome:* ' + field('name'),
          '*WhatsApp:* ' + field('phone'),
          '*Cargo na clínica:* ' + field('profile'),
          '*Faturamento mensal:* ' + field('revenue')
        ].join('\n');
      }

      leadForm.addEventListener('submit', function(e){
        // Marca os campos invalidos so a partir da primeira tentativa de envio.
        leadForm.classList.add('is-validated');
        if(!leadForm.checkValidity()) return;
        e.preventDefault();
        // Bot com honeypot cheio: nao abre nada.
        var hp = document.getElementById('lf-website');
        if(hp && hp.value) return;

        var url = 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent(leadMessage());
        if(leadWaLink) leadWaLink.href = url;

        // Conversao para o GTM (sem dados pessoais).
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event:'generate_lead', form_id:'leadForm', revenue_range:field('revenue') });

        leadForm.hidden = true;
        leadSuccess.hidden = false;

        // Nova aba dentro do clique (o navegador nao bloqueia); se bloquear, abre na mesma aba.
        // ('noopener' nao vai no window.open porque faria ele devolver null sempre.)
        var win = window.open(url, '_blank');
        if(win){ try { win.opener = null; } catch(err){} }
        else { window.location.href = url; }
      });
    }

    // CTAs que levam ao formulario: apos a rolagem, o cursor cai no primeiro campo.
    // So no mouse: no touch isso abriria o teclado no meio da rolagem.
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    document.querySelectorAll('[data-form-jump]').forEach(function(a){
      a.addEventListener('click', function(){
        var first = document.getElementById('lf-name');
        if(!first || !finePointer) return;
        setTimeout(function(){
          try { first.focus({ preventScroll:true }); } catch(err){ first.focus(); }
        }, reduced ? 120 : 900);
      });
    });
  })();
