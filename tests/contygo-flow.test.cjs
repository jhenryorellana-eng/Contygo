const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const root = path.resolve(__dirname, '..');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  return resolve.call(this, request.startsWith('@/') ? path.join(root, request.slice(2)) : request, ...args);
};
for (const extension of ['.ts', '.tsx']) {
  require.extensions[extension] = (mod, filename) => {
    const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    mod._compile(output, filename);
  };
}
require.extensions['.css'] = (mod) => { mod.exports = {}; };

const { SERVICES } = require('../lib/services.ts');
const { CONTYGO_SERVICES } = require('../lib/contygo-catalog.ts');
const { CONTYGO_DELIVERABLES } = require('../lib/contygo-deliverables.ts');
const { getContygoServiceUrl, getSelfServiceUrl, getServicePresentationUrl } = require('../lib/contygo.ts');
const { getServicePresentation } = require('../lib/contygo-presentation.ts');
const ServicePresentation = require('../components/contygo/ServicePresentation.tsx').default;
const DirectContractEntry = require('../components/DirectContractEntry.tsx').default;
const SharedClosing = require('../components/contygo/juvenil/PaperPlaneClosing.tsx').default;
const { getRebuildPlatformFilm, getRebuildServiceFilm } = require('../lib/contygo-rebuild-media.ts');
const { closingScript, closingAction } = require('../components/contygo/juvenil/closingSpeech.ts');
const ResultSlide = require('../components/ResultSlide.tsx').default;
const load = Module._load;
Module._load = function (request, ...args) {
  if (request === 'next/navigation') return { useRouter: () => ({ push() {} }) };
  return load.call(this, request, ...args);
};
const ServiceFunnel = require('../components/ServiceFunnel.tsx').default;
Module._load = load;
const destinations = {
  'visa-juvenil': 'visa-juvenil-premium', 'i-360': 'i-360', 'i-485': 'i-485',
  asilo: 'asilo-politico', 'reforzar-asilo': 'reforzar-asilo', apelacion: 'apelacion',
  'cambio-corte': 'cambio-de-corte', itin: 'itin-number', impuestos: 'taxes',
  'evaluacion-asilo': 'evaluacion-asilo', reapertura: 'reapertura-in-absentia', llc: 'llc-florida',
  'preparacion-audiencia': 'preparacion-de-audiencia',
  // 26-10-2026: el servicio de contygo que faltaba en la landing.
  'permiso-de-trabajo': 'permiso-de-trabajo',
  // 26-10-2026: gratis por cuenta propia; su camino pagado se contratará en contygo con este slug.
  'loteria-dv-2027': 'loteria-visas-dv-2027',
};

// 09-12-2026 · Links separados, los dos flujos del dueño (un asesor en su chat, o el bot de las redes sociales): «al final
// ya no debe salir el tema del contrato» y «debe decirle a los usuarios que deberían volver a responder a los asesores o
// al bot». El cierre aprobado se queda (el avión, el nombre, el vídeo); cambia lo que pide: volver al chat y escribir «Listo».
// 14-12-2026 · Un vídeo por servicio: el cierre llega justo después de la evaluación, sin vídeo delante. Solo la Lotería
// (oculta) conserva su segundo vídeo.
test('los servicios usan el cierre aprobado y su nombre, sin vídeo delante; al final piden volver al chat, sin hablar del contrato',()=>{
  const words=markup=>markup.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  for(const service of CONTYGO_SERVICES){
    const film=getRebuildPlatformFilm(service.id),single=service.id!=='loteria-dv-2027';
    const markup=renderToStaticMarkup(React.createElement(SharedClosing,{autoPlay:true,service,film,displayName:'Ana',skipFilm:single}));
    assert(markup.includes(`data-service-id="${service.id}"`),service.id);
    if(single){
      assert.equal(film.src,null,service.id);
      assert.match(markup,/data-empty="true"/,service.id);
      assert.doesNotMatch(markup,/<video[^>]* (src|poster)=/,service.id);
    }else{
      assert(markup.includes(`src="${film.src}"`),service.id);
      assert(fs.existsSync(path.join(root,'public',film.src)),service.id);
    }
    assert(!markup.includes('PRUEBA DEL CIERRE'),service.id);
    assert(!markup.includes('Probar solo la transición'),service.id);
    const script=closingScript('Ana',service.id);
    if(service.id==='loteria-dv-2027'){
      // La Lotería (oculta) conserva su cierre: no tiene evaluación ni contrato, y su botón abre sus dos caminos.
      assert(markup.includes(`href="https://contygo.app/servicios/${destinations[service.id]}"`),service.id);
      assert(markup.includes('Ana, tu próximo paso merece claridad y compañía.'),service.id);
      assert(markup.includes(closingAction(service.id)),service.id);
      assert.equal(script.match(/Toca /g)?.length,1,service.id);
      continue;
    }
    assert(markup.includes('Ana, ya terminaste tu evaluación.'),service.id);
    assert(markup.includes('Vuelve a tu chat y escribe'),service.id);
    assert(markup.includes('<strong>Listo</strong>'),service.id);
    assert(words(markup).includes('¿No tienes un chat con nosotros? Escríbenos por WhatsApp'),service.id);
    // Ni el contrato ni la ficha de la plataforma: el único enlace es el WhatsApp del equipo, para quien entró sin chat.
    assert.doesNotMatch(words(markup),/contrato/i,service.id);
    assert(!markup.includes('contygo.app/servicios/'),service.id);
    assert.deepEqual([...markup.matchAll(/href="([^"]+)"/g)].map(match=>match[1].split('?')[0].replace(/\d+$/,'')),['https://wa.me/'],service.id);
    assert.match(markup,/href="https:\/\/wa\.me\/\d+\?text=Listo\.%20Ya%20vi%20el%20video/,service.id);
    // La voz dice lo mismo: terminó, vuelva al chat donde recibió el enlace y escriba «Listo». Nada que tocar.
    assert.match(script,/^Ana, ya terminaste tu evaluación\. .*Ahora vuelve al chat donde recibiste este enlace y escribe Listo\. Ahí te enviamos tu siguiente paso\./,service.id);
    assert.doesNotMatch(script,/Toca |contrato/i,service.id);
    // «Quedaron guardadas» solo se dice cuando el navegador las guardó de verdad.
    assert.match(closingScript('Ana',service.id,null,true),/^Ana, ya terminaste tu evaluación\. Tus respuestas quedaron guardadas\. Ahora vuelve/,service.id);
    assert.doesNotMatch(script,/guardadas/,service.id);
  }
});

test('el cierre con una persona: solo donde el caso lo pide, y con su botón',()=>{
  const closing=require('../components/contygo/juvenil/closingSpeech.ts');
  for(const variant of ['asesor','apelacion-asesor','asilo-asesor','asilo-apelacion']){
    assert.equal(closing.closingToChat('apelacion',variant),false,variant);
    assert.equal(closing.closingAction('apelacion',variant),'Hablar con un asesor',variant);
    assert.match(closing.closingScript('Ana','apelacion',variant),/Toca Hablar con un asesor/,variant);
  }
  for(const variant of ['audiencia-henry','audiencia-pronto','audiencia-revisar'])assert.equal(closing.closingAction('preparacion-audiencia',variant),'Hablar con Henry',variant);
  for(const variant of [null,'current','near','far','unknown','asilo-tiempo','asilo-sinfecha','asilo-pronto','audiencia-segunda','audiencia-tercera']){
    assert.equal(closing.closingToChat('i-485',variant),true,String(variant));
    assert.deepEqual(closing.closingTitle('i-485',variant),['Ya terminaste','tu evaluación.'],String(variant));
    assert.doesNotMatch(closing.closingLines('i-485',variant,true).join(' '),/contrato/i,String(variant));
    assert.ok(closing.closingLines('i-485',variant).join(' ').includes(closing.CHAT_CUE),'la voz llega a «y escribe Listo» y la pantalla enciende la palabra');
  }
});

// 14-12-2026 · El dueño: «ya no será vídeo, evaluación, vídeo y contrato; solo será vídeo, evaluación y contrato… este
// vídeo hace lo que hacían antes dos vídeos». Cada servicio tiene su vídeo (lib/contygo-video3.ts) y ningún segundo.
test('cada servicio tiene su propio vídeo, con portada y subtítulos, y ningún segundo vídeo',()=>{
  const {SERVICE_FILMS,hasSingleFilm}=require('../lib/contygo-video3.ts');
  const services=CONTYGO_SERVICES.filter(entry=>entry.id!=='loteria-dv-2027');
  assert.deepEqual(Object.keys(SERVICE_FILMS).sort(),services.map(entry=>entry.id).sort());
  assert.equal(new Set(Object.values(SERVICE_FILMS).map(film=>film.src)).size,services.length);
  const seconds=stamp=>stamp.split(':').reduce((sum,part)=>sum*60+Number(part),0);
  for(const {id} of services){
    const film=getRebuildServiceFilm(id);
    assert.deepEqual(film,SERVICE_FILMS[id],id);
    assert.equal(hasSingleFilm(id),true,id);
    for(const file of [film.src,film.poster,film.captions])assert(fs.existsSync(path.join(root,'public',file)),file);
    // El dueño: «el vídeo debe durar máximo 4 minutos».
    assert.ok(film.duration>90&&film.duration<=240,`${id}: ${film.duration}`);
    assert.ok(fs.statSync(path.join(root,'public',film.src)).size<50e6,`${id}: pesa menos de 50 MB`);
    // Los subtítulos son el guion con los tiempos de la narración: empiezan con ella y terminan antes que el vídeo.
    const vtt=fs.readFileSync(path.join(root,'public',film.captions),'utf8');
    assert.match(vtt,/^WEBVTT\n/,id);
    const cues=[...vtt.matchAll(/^(\d\d:\d\d:\d\d\.\d{3}) --> (\d\d:\d\d:\d\d\.\d{3})$/gm)].map(match=>[seconds(match[1]),seconds(match[2])]);
    assert.ok(cues.length>30,id);
    assert.ok(cues[0][0]<1.5&&cues.at(-1)[1]<film.duration&&cues.at(-1)[1]>film.duration-6,`${id}: ${cues[0][0]} … ${cues.at(-1)[1]} de ${film.duration}`);
    for(let index=0;index<cues.length;index++){
      assert.ok(cues[index][1]>cues[index][0],`${id}: subtítulo ${index+1}`);
      if(index)assert.ok(cues[index][0]>=cues[index-1][1],`${id}: el subtítulo ${index+1} no pisa al anterior`);
    }
    assert.doesNotMatch(vtt,/garantiz\w+ resultados/i,`${id}: el cierre no dice «no garantizamos resultados»`);
    // Sin segundo vídeo: la guía pasa de la evaluación a su cierre.
    assert.deepEqual([getRebuildPlatformFilm(id).src,getRebuildPlatformFilm(id).provisional],[null,undefined],id);
  }
  // La Lotería (oculta) conserva sus dos vídeos, y el segundo se ve hasta su final.
  const media=require('../lib/contygo-rebuild-media.ts');
  assert.equal(hasSingleFilm('loteria-dv-2027'),false);
  assert.equal(getRebuildPlatformFilm('loteria-dv-2027').src,require('../lib/contygo-video2.ts').TECH_PLATFORM_FILMS['loteria-dv-2027'].src);
  assert.equal(getRebuildPlatformFilm('loteria-dv-2027').endAt,undefined);
  assert.equal(media.PLATFORM_FILM_ENDS['loteria-dv-2027'],undefined);
  assert.notEqual(getRebuildServiceFilm('loteria-dv-2027').src,getRebuildPlatformFilm('loteria-dv-2027').src);
});

test('los servicios públicos enlazan a su ficha específica en ContyGo', () => {
  assert.deepEqual(CONTYGO_SERVICES.map(service => service.id).sort(), Object.keys(destinations).sort());
  for (const [id, slug] of Object.entries(destinations)) {
    assert.equal(getContygoServiceUrl(id), `https://contygo.app/servicios/${slug}`, id);
    assert.equal(getServicePresentationUrl(id), `/servicios/${slug}`, id);
  }
  for (const id of ['unknown', '__proto__', 'constructor', 'toString']) {
    assert.equal(getContygoServiceUrl(id), null);
    assert.equal(getServicePresentationUrl(id), null);
  }
});

test('las nueve rutas de evaluación muestran contratación antes del video y permiten ir a preguntas', () => {
  for (const service of SERVICES) {
    const markup = renderToStaticMarkup(React.createElement(ServiceFunnel, { serviceId: service.id }));
    const href = `https://contygo.app/servicios/${destinations[service.id]}`;
    assert.ok(markup.includes(`href="${href}" target="_blank" rel="noopener noreferrer"`), service.id);
    assert.ok(markup.indexOf('Iniciar contratación') < markup.indexOf('video slide-anim'), service.id);
    assert.ok(markup.includes('Prefiero responder unas preguntas'), service.id);
    const navigation = markup.match(/<nav class="navbar">([\s\S]*?)<\/nav>/)?.[1];
    const nextButton = navigation?.match(/<button[^>]*>Ir a preguntas/);
    assert.ok(nextButton, `Falta la salida directa a preguntas: ${service.id}`);
    assert.ok(!nextButton[0].includes('disabled'), `Video obligatorio: ${service.id}`);
  }
});

test('la entrada directa muestra el nombre y nunca un precio fijo (el precio llega vivo del catálogo)', () => {
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  for (const service of CONTYGO_SERVICES) {
    const markup = renderToStaticMarkup(React.createElement(DirectContractEntry, { serviceId: service.id, onChooseQuestions() {} }));
    assert.ok(markup.includes(service.name), service.id);
    assert.ok(!markup.includes(dollars.format(service.price)) && !markup.includes('Desde'), service.id);
    assert.ok(markup.includes('confirma tu correo'), service.id);
    assert.ok(!markup.includes('<form'), service.id);
  }
  assert.equal(renderToStaticMarkup(React.createElement(DirectContractEntry, { serviceId: 'unknown', onChooseQuestions() {} })), '');
});

function render(service, tone) {
  return renderToStaticMarkup(React.createElement(ResultSlide, {
    service, result: { tone, message: 'Resultado de ejemplo' }, answers: {},
    isActive: false, onRestart() {}, onTryOthers() {},
  }));
}

test('los nueve servicios ofrecen su contrato correcto antes de pedir datos de contacto', () => {
  assert.equal(SERVICES.length, 9);
  for (const service of SERVICES) {
    const markup = render(service, 'success');
    const href = `https://contygo.app/servicios/${destinations[service.id]}`;
    assert.ok(destinations[service.id], `Falta un destino para ${service.id}`);
    assert.ok(markup.includes(`href="${href}" target="_blank" rel="noopener noreferrer"`), service.id);
    assert.ok(markup.indexOf('Crear mi contrato') < markup.indexOf('<form'), service.id);
    assert.ok(markup.includes('Prefiero escribir sin dejar mis datos'), 'La asistencia sigue disponible');
  }
});

test('la apelación urgente permite contratar y los resultados pendientes de revisión no ofrecen compra', () => {
  const appeal = SERVICES.find(s => s.id === 'apelacion');
  const urgent = appeal.evaluate({ dias: '20-30' }, appeal);
  assert.equal(urgent.tone, 'urgent');
  assert.ok(render(appeal, urgent.tone).includes('https://contygo.app/servicios/apelacion'));
  for (const service of SERVICES) {
    assert.ok(!render(service, 'contact').includes('Crear mi contrato'));
    assert.ok(render(service, 'contact').includes('Escribirnos por WhatsApp'));
    assert.ok(!render(service, 'denied').includes('Crear mi contrato'));
  }
});

test('un servicio desconocido o un resultado no calificado nunca produce un destino de compra', () => {
  for (const id of ['unknown', '__proto__', 'constructor']) assert.equal(getSelfServiceUrl(id, 'success'), null);
  assert.equal(getSelfServiceUrl('visa-juvenil', 'denied'), null);
  assert.equal(getSelfServiceUrl('i-485', 'contact'), null);
});

test('los servicios pasan por presentación antes de enlazar al contrato correcto, sin cuestionario', () => {
  // La Lotería de Visas es gratis: no tiene página de contrato (/servicios), sí su guía.
  for (const service of CONTYGO_SERVICES.filter(item => !item.free)) {
    const markup = renderToStaticMarkup(React.createElement(ServicePresentation, { service }));
    const presentation = getServicePresentation(service.id);
    assert.ok(markup.indexOf('Presentación del servicio') < markup.indexOf('Crear mi contrato en ContyGo'), service.id);
    assert.ok(markup.includes(`href="https://contygo.app/servicios/${destinations[service.id]}"`), service.id);
    assert.ok(!markup.includes('<form'), service.id);
    if (presentation) {
      assert.ok(fs.existsSync(path.join(root, 'public', presentation.src)), service.id);
      assert.ok(markup.includes(`src="${presentation.src}"`), service.id);
    } else {
      assert.ok(markup.includes('todavía no está disponible'), service.id);
      assert.ok(!markup.includes('<video'), service.id);
    }
  }
});

test('la guía de un servicio empieza con «Conoce la propuesta»', () => {
  // El dueño, 09-12-2026: «en el botón de inicio sale "comenzar mi evaluación" y no debe ser así, debería decir "conoce la propuesta"».
  const route = fs.readFileSync(path.join(root, 'components/contygo/rebuild/ServiceRoute.tsx'), 'utf8');
  assert.match(route, /lottery \? "Comenzar" : "Conoce la propuesta"/);
  assert.equal(route.includes('Comenzar mi evaluación'), false);
});
