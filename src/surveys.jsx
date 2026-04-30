// Surveys module — analytics, heatmap, DnD builder, auto-enrichment, CSV export
const { useState: useStateSv, useMemo: useMemoSv, useRef: useRefSv } = React;

function Surveys({ state, dispatch }) {
  const { CRMData } = window;
  const { fmtDateShort } = CRMData;
  const [view, setView] = useStateSv({ kind:'list' });

  const openSurvey = (id) => setView({ kind:'detail', id });
  const newSurvey = () => setView({ kind:'new' });

  if (view.kind === 'detail') {
    return <SurveyDetail survey={state.surveys.find(s=>s.id===view.id)}
      state={state} dispatch={dispatch} onBack={()=>setView({kind:'list'})}
      onFill={()=>setView({kind:'fill', id:view.id})}/>;
  }
  if (view.kind === 'fill') {
    return <SurveyFillView survey={state.surveys.find(s=>s.id===view.id)}
      state={state} dispatch={dispatch}
      onBack={()=>setView({kind:'detail', id:view.id})}/>;
  }
  if (view.kind === 'new') {
    return <NewSurveyBuilder onBack={()=>setView({kind:'list'})}
      onCreate={(s)=>{ dispatch({ type:'ADD_SURVEY', survey:s }); setView({kind:'list'}); }}/>;
  }

  return (
    <div className="p-5 max-w-[1440px] mx-auto fade-in">
      <PageHeader
        title="Encuestas"
        subtitle="Validación y enriquecimiento de base de hospitales"
        actions={<Button icon="plus" variant="primary" onClick={newSurvey}>Nueva encuesta</Button>}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mt-4">
        <MiniStat label="Encuestas activas" value={state.surveys.filter(s=>s.status==='active').length} color="#10B981"/>
        <MiniStat label="Respuestas totales" value={state.surveys.reduce((a,s)=>a+(s.responses?.length||0),0)} color="#7C3AED"/>
        <MiniStat label="Hospitales contactados" value={state.surveys.reduce((a,s)=>a+(s.sent||0),0)} color="#3B82F6"/>
        <MiniStat label="Tasa apertura prom." value={avgOpenRate(state.surveys) + '%'} color="#F59E0B"/>
      </div>

      <div className="bg-card hairline rounded-lg mt-3 overflow-hidden">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="hairline-b text-left">
              <Th>Campaña</Th>
              <Th>Estado</Th>
              <Th>Segmento</Th>
              <Th>Fechas</Th>
              <Th>Respuestas</Th>
              <Th className="text-right pr-5">Acciones</Th>
            </tr>
          </thead>
          <tbody>
            {state.surveys.map(s => {
              const pct = s.sent ? Math.round(100 * (s.responses?.length||0) / s.sent) : 0;
              const statusColor = s.status==='active' ? '#10B981' : s.status==='draft' ? '#F59E0B' : '#8888AA';
              const statusLabel = s.status==='active' ? 'Activa' : s.status==='draft' ? 'Borrador' : 'Cerrada';
              return (
                <tr key={s.id} onClick={()=>openSurvey(s.id)}
                    className="hairline-b hover:bg-[#1f1f33] cursor-pointer row-hover group">
                  <Td>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-[10.5px] text-muted mt-0.5 truncate max-w-[340px]">{s.intro}</div>
                  </Td>
                  <Td><Chip color={statusColor}>{statusLabel}</Chip></Td>
                  <Td className="text-muted text-[11.5px]">{s.segment}</Td>
                  <Td className="text-[11.5px] text-muted">
                    {fmtDateShort(s.startDate)} → {fmtDateShort(s.endDate)}
                  </Td>
                  <Td>
                    <div className="w-[160px]">
                      <div className="flex items-center justify-between text-[10px] text-muted tabular-nums mb-1">
                        <span>{s.responses?.length||0} / {s.sent}</span>
                        <span>{pct}%</span>
                      </div>
                      <Progress value={pct} color="#10B981"/>
                    </div>
                  </Td>
                  <Td className="text-right pr-5">
                    <div className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100">
                      <IconBtn icon="eye"      title="Ver respuestas" onClick={(e)=>{e.stopPropagation(); openSurvey(s.id);}}/>
                      <IconBtn icon="download" title="Exportar CSV" onClick={(e)=>{e.stopPropagation(); exportSurveyCSV(s, state);}}/>
                      <IconBtn icon="archive"  title="Archivar" onClick={(e)=>e.stopPropagation()}/>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {state.surveys.length === 0 && (
          <EmptyState title="Sin encuestas aún"
            subtitle="Crea tu primera encuesta para validar la base de hospitales."
            action={<Button variant="primary" icon="plus" onClick={newSurvey}>Nueva encuesta</Button>}/>
        )}
      </div>
    </div>
  );
}

function avgOpenRate(surveys) {
  const active = surveys.filter(s => s.sent > 0 && s.opened !== undefined);
  if (!active.length) return 0;
  return Math.round(100 * active.reduce((a,s)=>a + s.opened/s.sent, 0) / active.length);
}

// ── Survey Detail ─────────────────────────────────────────
function SurveyDetail({ survey, state, dispatch, onBack, onFill }) {
  const { CRMData } = window;
  const { fmtDateShort, contactById } = CRMData;
  const [tab, setTab] = useStateSv('responses');
  const [selectedRespId, setSelectedRespId] = useStateSv(survey.responses?.[0]?.id || null);
  const resp = survey.responses?.find(r => r.id === selectedRespId);
  const respContact = resp ? contactById(resp.contactId) : null;

  const completeness = useMemoSv(() => {
    if (!resp) return 0;
    const total = survey.questions.length;
    const answered = survey.questions.filter(q => {
      const v = resp.answers[q.id];
      return v !== undefined && v !== '' && !(Array.isArray(v) && v.length===0);
    }).length;
    return Math.round(100 * answered / total);
  }, [resp, survey]);

  return (
    <div className="p-5 max-w-[1440px] mx-auto fade-in">
      <button onClick={onBack} className="text-[11.5px] text-muted hover:text-ink inline-flex items-center gap-1 mb-2">
        <Icon name="chevron" size={12} className="rotate-180"/> Volver a encuestas
      </button>

      <PageHeader
        title={survey.name}
        subtitle={survey.intro}
        actions={<>
          <Button variant="primary" icon="plus" onClick={onFill}>Nueva visita</Button>
          <Button variant="outline" icon="download" onClick={()=>exportSurveyCSV(survey, state)}>Exportar CSV</Button>
        </>}
      />

      {/* Tabs */}
      <div className="flex items-center gap-1 mt-4 hairline-b">
        {[
          { id:'responses', label:'Respuestas',  icon:'eye'     },
          { id:'analytics', label:'Analytics',   icon:'bars'    },
          { id:'heatmap',   label:'Mapa de calor',icon:'dashboard'},
        ].map(t => (
          <button key={t.id} onClick={()=>setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium border-b-2 -mb-px transition-colors
              ${tab===t.id ? 'border-purple2 text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
            <Icon name={t.icon} size={12}/> {t.label}
          </button>
        ))}
      </div>

      {tab === 'responses' && (
        <div className="grid grid-cols-12 gap-3 mt-4">
          {/* Respondents list */}
          <div className="col-span-12 md:col-span-4 bg-card hairline rounded-lg overflow-hidden">
            <div className="px-4 py-3 hairline-b">
              <div className="text-[10px] uppercase tracking-wider text-muted font-medium">Respuestas recibidas</div>
              <div className="text-[15px] font-semibold mt-0.5">{survey.responses.length} de {survey.sent}</div>
              <div className="mt-2"><Progress value={survey.sent ? (survey.responses.length/survey.sent)*100 : 0} color="#10B981"/></div>
            </div>
            <div>
              {survey.responses.map(r => {
                const c = contactById(r.contactId);
                const active = r.id === selectedRespId;
                return (
                  <button key={r.id} onClick={()=>setSelectedRespId(r.id)}
                    className={`w-full text-left px-4 py-2.5 hairline-b last:border-b-0 row-hover ${active?'bg-[#1f1f33]':'hover:bg-[#18182a]'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[12px] font-medium truncate">{c?.name || 'Anónimo'}</div>
                        <div className="text-[10px] text-muted truncate mt-0.5">{c?.institution}</div>
                      </div>
                      <div className="text-[9.5px] text-muted tabular-nums shrink-0">{fmtDateShort(r.respondedAt)}</div>
                    </div>
                  </button>
                );
              })}
              {survey.responses.length === 0 && (
                <div className="px-4 py-10 text-center text-[11.5px] text-muted">Sin respuestas aún.</div>
              )}
            </div>
          </div>

          {/* Response detail */}
          <div className="col-span-12 md:col-span-8 bg-card hairline rounded-lg p-4">
            {resp ? (
              <>
                <div className="flex items-start justify-between gap-3 pb-3 hairline-b">
                  <div>
                    <div className="text-[14px] font-semibold">{respContact?.name}</div>
                    <div className="text-[11px] text-muted">{respContact?.title} · {respContact?.institution}</div>
                    <div className="text-[10px] text-muted mt-0.5 flex items-center gap-2">
                      <span>Respondió {fmtDateShort(resp.respondedAt)}</span>
                      {resp.durationMins && <span>· {resp.durationMins} min para completar</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[9.5px] uppercase tracking-wider text-muted">Completitud</div>
                    <div className="text-[18px] font-semibold tabular-nums" style={{color: completeness>=80?'#10B981':completeness>=50?'#F59E0B':'#EF4444'}}>{completeness}%</div>
                  </div>
                </div>

                <div className="mt-3 space-y-3">
                  {survey.questions.map((q, i) => (
                    <AnswerBlock key={q.id} index={i+1} question={q} answer={resp.answers[q.id]}/>
                  ))}
                </div>

                <div className="mt-4 pt-3 hairline-t">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Campos enriquecidos al contacto</div>
                    <Chip color="#10B981">Auto-sincronizado</Chip>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11.5px]">
                    <EnrichRow k="No. de camas"       v={resp.answers.q1}/>
                    <EnrichRow k="Equipos adquiridos" v={Array.isArray(resp.answers.q2)?resp.answers.q2.join(', '):resp.answers.q2}/>
                    <EnrichRow k="Urgencia UCI"       v={resp.answers.q3 ? resp.answers.q3 + ' / 5' : null}/>
                    <EnrichRow k="Presupuesto asignado" v={resp.answers.q4}/>
                    <EnrichRow k="Decisor de compras" v={resp.answers.q5}/>
                    <EnrichRow k="Presupuesto MXN"    v={resp.answers.q6 ? '$'+Number(resp.answers.q6).toLocaleString('es-MX') : null}/>
                  </div>
                  <div className="mt-2 text-[10.5px] text-muted flex items-center gap-1.5">
                    <Icon name="check" size={11} className="text-green2"/>
                    Perfil de <span className="text-ink">{respContact?.name}</span> se actualizó automáticamente al recibirse la respuesta.
                  </div>
                </div>
              </>
            ) : (
              <EmptyState title="Selecciona una respuesta" subtitle="Elige un hospital de la lista para ver sus respuestas." icon="eye"/>
            )}
          </div>
        </div>
      )}

      {tab === 'analytics' && <SurveyAnalytics survey={survey}/>}
      {tab === 'heatmap'   && <SurveyHeatmap survey={survey} state={state}/>}
    </div>
  );
}

// ── Analytics tab ─────────────────────────────────────────
function SurveyAnalytics({ survey }) {
  const openRate = survey.sent ? Math.round(100 * survey.opened / survey.sent) : 0;
  const responseRate = survey.sent ? Math.round(100 * survey.responses.length / survey.sent) : 0;
  const avgMins = survey.responses.length
    ? (survey.responses.reduce((a,r)=>a+(r.durationMins||0),0) / survey.responses.length).toFixed(1)
    : survey.avgResponseMins || '—';

  // Answer-rate per question
  const qStats = survey.questions.map(q => {
    const answered = survey.responses.filter(r => {
      const v = r.answers[q.id];
      return v !== undefined && v !== '' && !(Array.isArray(v) && v.length===0);
    }).length;
    const rate = survey.responses.length ? Math.round(100 * answered / survey.responses.length) : 0;
    return { q, answered, rate };
  }).sort((a,b) => b.rate - a.rate);

  return (
    <div className="grid grid-cols-12 gap-3 mt-4">
      <div className="col-span-12 md:col-span-4 bg-card hairline rounded-lg p-4 card-hover">
        <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Tasa de apertura</div>
        <div className="text-[26px] font-semibold mt-1 tabular-nums">{openRate}%</div>
        <div className="text-[10.5px] text-muted mt-0.5">{survey.opened} abrieron de {survey.sent} enviados</div>
        <div className="mt-2"><Progress value={openRate} color="#F59E0B"/></div>
      </div>
      <div className="col-span-12 md:col-span-4 bg-card hairline rounded-lg p-4 card-hover">
        <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Tasa de respuesta</div>
        <div className="text-[26px] font-semibold mt-1 tabular-nums">{responseRate}%</div>
        <div className="text-[10.5px] text-muted mt-0.5">{survey.responses.length} completaron de {survey.sent}</div>
        <div className="mt-2"><Progress value={responseRate} color="#10B981"/></div>
      </div>
      <div className="col-span-12 md:col-span-4 bg-card hairline rounded-lg p-4 card-hover">
        <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Tiempo promedio</div>
        <div className="text-[26px] font-semibold mt-1 tabular-nums">{avgMins} <span className="text-[14px] text-muted font-normal">min</span></div>
        <div className="text-[10.5px] text-muted mt-0.5">por respuesta completa</div>
      </div>

      {/* Funnel of responses */}
      <div className="col-span-12 bg-card hairline rounded-lg p-4">
        <h3 className="text-[13px] font-semibold mb-3">Embudo de participación</h3>
        <div className="space-y-2">
          {[
            { label:'Enviadas',     count: survey.sent,                color:'#8888AA' },
            { label:'Abiertas',     count: survey.opened,              color:'#F59E0B' },
            { label:'Respondidas',  count: survey.responses.length,    color:'#10B981' },
          ].map((row, i, arr) => {
            const max = arr[0].count || 1;
            const w = Math.max(8, (row.count / max) * 100);
            const pct = survey.sent ? Math.round(100 * row.count / survey.sent) : 0;
            return (
              <div key={row.label} className="flex items-center gap-3">
                <div className="w-[110px] text-[11.5px] text-muted">{row.label}</div>
                <div className="flex-1 h-7 bg-[#0D0D14] hairline rounded-md overflow-hidden relative">
                  <div className="h-full flex items-center px-2.5 text-[11.5px] font-medium tabular-nums text-white"
                       style={{ width: w+'%', background: row.color, opacity: 0.9 }}>
                    {row.count}
                  </div>
                </div>
                <div className="w-[50px] text-right text-[11.5px] tabular-nums text-muted">{pct}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Questions by answer rate */}
      <div className="col-span-12 bg-card hairline rounded-lg p-4">
        <h3 className="text-[13px] font-semibold mb-3">Preguntas con más respuestas</h3>
        <div className="space-y-2">
          {qStats.map((s, i) => (
            <div key={s.q.id} className="flex items-center gap-3">
              <div className="w-5 h-5 rounded bg-[#0D0D14] hairline flex items-center justify-center text-[10px] text-muted shrink-0">{i+1}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="text-[11.5px] truncate" title={s.q.label}>{s.q.label}</div>
                  <div className="text-[11px] tabular-nums text-muted shrink-0">{s.answered}/{survey.responses.length} · {s.rate}%</div>
                </div>
                <Progress value={s.rate} color={s.rate>=80?'#10B981':s.rate>=50?'#F59E0B':'#EF4444'}/>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Heatmap tab ───────────────────────────────────────────
function SurveyHeatmap({ survey, state }) {
  const { CRMData } = window;
  const { contactById, INST_TYPES, CITIES } = CRMData;

  // Matrix: rows = cities, cols = institution types. Cell = avg completeness %
  const matrix = CITIES.map(city => {
    const row = { city, cells: {} };
    INST_TYPES.forEach(type => {
      const inBucket = state.contacts.filter(c => c.city === city && c.type === type);
      const responses = inBucket.map(c => survey.responses.find(r => r.contactId === c.id)).filter(Boolean);
      const avgComp = responses.length === 0 ? null
        : Math.round(responses.reduce((a,r) => {
            const answered = survey.questions.filter(q => {
              const v = r.answers[q.id];
              return v !== undefined && v !== '' && !(Array.isArray(v) && v.length===0);
            }).length;
            return a + (100 * answered / survey.questions.length);
          }, 0) / responses.length);
      row.cells[type] = { count: inBucket.length, responses: responses.length, avgComp };
    });
    return row;
  });

  // Per-hospital list for bottom detail
  const perHospital = state.contacts.map(c => {
    const r = survey.responses.find(x => x.contactId === c.id);
    const answered = r ? survey.questions.filter(q => {
      const v = r.answers[q.id]; return v !== undefined && v !== '' && !(Array.isArray(v) && v.length===0);
    }).length : 0;
    const completeness = r ? Math.round(100 * answered / survey.questions.length) : null;
    return { c, responded: !!r, completeness };
  }).sort((a,b) => (b.completeness||0) - (a.completeness||0));

  const cellColor = (pct) => {
    if (pct === null || pct === undefined) return { bg:'#0D0D14', color:'#6a6a88' };
    if (pct >= 85) return { bg:'#10B981', color:'#fff' };
    if (pct >= 65) return { bg:'#7C3AED', color:'#fff' };
    if (pct >= 40) return { bg:'#F59E0B', color:'#fff' };
    return { bg:'#EF4444', color:'#fff' };
  };

  return (
    <div className="mt-4 space-y-3">
      <div className="bg-card hairline rounded-lg p-4">
        <div className="flex items-start justify-between mb-3 flex-wrap gap-3">
          <div>
            <h3 className="text-[13px] font-semibold">Mapa de calor · ciudad × tipo</h3>
            <p className="text-[11px] text-muted mt-0.5">Completitud promedio de respuestas por segmento</p>
          </div>
          <div className="flex items-center gap-2 text-[10.5px]">
            <LegendDot color="#EF4444" label="0-40%"/>
            <LegendDot color="#F59E0B" label="40-65%"/>
            <LegendDot color="#7C3AED" label="65-85%"/>
            <LegendDot color="#10B981" label="85-100%"/>
            <LegendDot color="#0D0D14" label="Sin datos" border/>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[11.5px]" style={{ borderCollapse:'separate', borderSpacing:'4px' }}>
            <thead>
              <tr>
                <th className="text-left px-2 py-1 text-[10.5px] font-medium uppercase tracking-wider text-muted">Ciudad</th>
                {INST_TYPES.map(t => (
                  <th key={t} className="text-left px-2 py-1 text-[10.5px] font-medium uppercase tracking-wider text-muted">{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map(row => (
                <tr key={row.city}>
                  <td className="px-2 py-1 font-medium text-ink">{row.city}</td>
                  {INST_TYPES.map(t => {
                    const cell = row.cells[t];
                    const { bg, color } = cellColor(cell.avgComp);
                    return (
                      <td key={t} className="p-0">
                        <div className="rounded-md px-2.5 py-2.5 hairline transition-transform hover:scale-[1.03] cursor-default"
                             style={{ background: bg, color, borderColor: cell.avgComp===null ? '#2A2A45' : bg }}
                             title={cell.avgComp===null ? 'Sin respuestas' : `${cell.responses} de ${cell.count} contactos · ${cell.avgComp}% completitud`}>
                          <div className="text-[14px] font-semibold tabular-nums leading-none">
                            {cell.avgComp===null ? '—' : cell.avgComp + '%'}
                          </div>
                          <div className="text-[9.5px] mt-1 opacity-85 tabular-nums">
                            {cell.responses}/{cell.count}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-hospital bars */}
      <div className="bg-card hairline rounded-lg p-4">
        <h3 className="text-[13px] font-semibold mb-3">Por hospital · {perHospital.filter(x=>x.responded).length} respondieron</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {perHospital.map(({ c, responded, completeness }) => {
            const { bg } = cellColor(completeness);
            return (
              <div key={c.id} className="hairline rounded-md px-2.5 py-2 flex items-center gap-2.5 card-hover">
                <div className="w-8 h-8 rounded-md flex items-center justify-center text-[10px] font-semibold shrink-0 tabular-nums"
                     style={{ background: responded ? bg : '#0D0D14', color: responded ? '#fff' : '#6a6a88', border: '0.5px solid ' + (responded?bg:'#2A2A45') }}>
                  {responded ? completeness + '%' : '—'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] font-medium truncate">{c.institution}</div>
                  <div className="text-[10px] text-muted truncate">{c.city} · {c.type}</div>
                </div>
                {responded && <Icon name="check" size={12} className="text-green2 shrink-0"/>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function LegendDot({ color, label, border }) {
  return (
    <span className="inline-flex items-center gap-1 text-muted">
      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: color, border: border ? '0.5px solid #2A2A45' : 'none' }}/>
      {label}
    </span>
  );
}

// ── CSV export ────────────────────────────────────────────
function exportSurveyCSV(survey, state) {
  const { contactById } = window.CRMData;
  const headers = ['Contacto','Institución','Ciudad','Tipo','Fecha respuesta','Duración (min)','Completitud %',
    ...survey.questions.map(q => '"' + q.label.replace(/"/g,'""') + '"')];
  const rows = survey.responses.map(r => {
    const c = contactById(r.contactId);
    const answered = survey.questions.filter(q => {
      const v = r.answers[q.id]; return v !== undefined && v !== '' && !(Array.isArray(v) && v.length===0);
    }).length;
    const comp = Math.round(100 * answered / survey.questions.length);
    return [
      csvEsc(c?.name || 'Anónimo'),
      csvEsc(c?.institution || ''),
      csvEsc(c?.city || ''),
      csvEsc(c?.type || ''),
      r.respondedAt || '',
      r.durationMins || '',
      comp,
      ...survey.questions.map(q => {
        const v = r.answers[q.id];
        if (Array.isArray(v)) return csvEsc(v.join('; '));
        if (v === undefined || v === null) return '';
        return csvEsc(String(v));
      })
    ].join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = (survey.name.replace(/[^a-z0-9]+/gi,'_') || 'encuesta') + '.csv';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url), 500);
}
function csvEsc(s) {
  if (s === null || s === undefined) return '';
  const str = String(s);
  if (/[",\n]/.test(str)) return '"' + str.replace(/"/g,'""') + '"';
  return str;
}

// ── Shared small components ───────────────────────────────
function AnswerBlock({ index, question, answer }) {
  const render = () => {
    if (answer === undefined || answer === null || answer === '') return <span className="text-muted italic">Sin respuesta</span>;
    if (question.type === 'multi' && Array.isArray(answer)) {
      return (
        <div className="flex flex-wrap gap-1.5 mt-1">
          {answer.map(a => <Chip key={a} color="#7C3AED">{a}</Chip>)}
        </div>
      );
    }
    if (question.type === 'scale') {
      return (
        <div className="flex items-center gap-1 mt-1">
          {[1,2,3,4,5].map(n => (
            <div key={n} className="w-6 h-6 rounded-md hairline flex items-center justify-center text-[11px] font-medium"
              style={{ background: n<=answer?'#7C3AED':'transparent', color: n<=answer?'#fff':'#8888AA', borderColor: n<=answer?'#7C3AED':'#2A2A45' }}>
              {n}
            </div>
          ))}
          <span className="ml-2 text-[11.5px] text-muted">{answer} / 5</span>
        </div>
      );
    }
    if (question.type === 'yesno') return <Chip color={answer==='Sí'?'#10B981':'#EF4444'}>{answer}</Chip>;
    if (question.type === 'number') return <span className="tabular-nums">{Number(answer).toLocaleString('es-MX')}</span>;
    return <span>{answer}</span>;
  };
  return (
    <div>
      <div className="text-[10.5px] text-muted font-medium flex items-center gap-2">
        <span className="w-5 h-5 rounded bg-[#0D0D14] hairline inline-flex items-center justify-center text-[10px]">{index}</span>
        {question.label}
      </div>
      <div className="text-[12.5px] mt-1 ml-7">{render()}</div>
    </div>
  );
}
function EnrichRow({ k, v }) {
  return (
    <div className="hairline rounded-md p-2 bg-[#0D0D14]">
      <div className="text-[9.5px] uppercase tracking-wider text-muted">{k}</div>
      <div className="text-[11.5px] mt-0.5">{v || <span className="text-muted italic">—</span>}</div>
    </div>
  );
}
function MiniStat({ label, value, color }) {
  return (
    <div className="bg-card hairline rounded-lg p-3 relative overflow-hidden kpi-hover">
      <div className="absolute top-0 left-0 w-full h-[2px] kpi-bar" style={{ background: color }}/>
      <div className="text-[10px] uppercase tracking-wider text-muted font-medium">{label}</div>
      <div className="text-[20px] font-semibold mt-1 tabular-nums">{value}</div>
    </div>
  );
}

// ── New Survey Builder with DnD ───────────────────────────
function NewSurveyBuilder({ onBack, onCreate }) {
  const [f, setF] = useStateSv({
    name:'', intro:'', endDate:'', segment:'todos',
    questions:[{ id:'q1', type:'text', label:'', options:[] }]
  });
  const [dragIdx, setDragIdx] = useStateSv(null);
  const [overIdx, setOverIdx] = useStateSv(null);

  const addQ = () => setF(prev => ({
    ...prev,
    questions: [...prev.questions, { id:'q'+(prev.questions.length+1)+'_'+Date.now(), type:'text', label:'', options:[] }]
  }));
  const removeQ = (id) => setF(prev => ({ ...prev, questions: prev.questions.filter(q=>q.id!==id) }));
  const updateQ = (id, patch) => setF(prev => ({
    ...prev,
    questions: prev.questions.map(q => q.id===id ? { ...q, ...patch } : q)
  }));
  const addOption = (id) => {
    const q = f.questions.find(x=>x.id===id);
    updateQ(id, { options: [...(q.options||[]), ''] });
  };
  const updateOption = (id, i, v) => {
    const q = f.questions.find(x=>x.id===id);
    const opts = [...(q.options||[])]; opts[i] = v;
    updateQ(id, { options: opts });
  };
  const removeOption = (id, i) => {
    const q = f.questions.find(x=>x.id===id);
    updateQ(id, { options: q.options.filter((_,idx)=>idx!==i) });
  };

  // DnD reorder
  const onDragStart = (e, i) => {
    setDragIdx(i);
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', String(i)); } catch {}
  };
  const onDragOver = (e, i) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (overIdx !== i) setOverIdx(i);
  };
  const onDrop = (e, i) => {
    e.preventDefault();
    const from = dragIdx;
    if (from === null || from === i) { setDragIdx(null); setOverIdx(null); return; }
    setF(prev => {
      const arr = [...prev.questions];
      const [moved] = arr.splice(from, 1);
      arr.splice(i, 0, moved);
      return { ...prev, questions: arr };
    });
    setDragIdx(null); setOverIdx(null);
  };
  const onDragEnd = () => { setDragIdx(null); setOverIdx(null); };

  const valid = f.name.trim() && f.questions.every(q => q.label.trim());
  const create = (status) => {
    onCreate({
      id:'sv'+Date.now(),
      name: f.name.trim(),
      intro: f.intro.trim(),
      status,
      startDate: new Date().toISOString().slice(0,10),
      endDate: f.endDate,
      segment: segmentLabel(f.segment),
      sent: 0, opened: 0, received: 0,
      questions: f.questions,
      responses: [],
    });
  };

  return (
    <div className="p-5 max-w-[1200px] mx-auto fade-in">
      <button onClick={onBack} className="text-[11.5px] text-muted hover:text-ink inline-flex items-center gap-1 mb-2">
        <Icon name="chevron" size={12} className="rotate-180"/> Volver a encuestas
      </button>

      <PageHeader
        title="Nueva encuesta"
        subtitle="Diseña una campaña de validación o enriquecimiento"
        actions={<>
          <Button variant="outline" onClick={()=>create('draft')} disabled={!f.name.trim()}>Guardar borrador</Button>
          <Button variant="primary" icon="check" onClick={()=>create('active')} disabled={!valid}>Publicar</Button>
        </>}
      />

      <div className="grid grid-cols-12 gap-3 mt-4">
        <div className="col-span-12 lg:col-span-7 space-y-3">
          <section className="bg-card hairline rounded-lg p-4 space-y-2.5">
            <Field label="Nombre de la campaña" required>
              <TextInput value={f.name} onChange={(v)=>setF({...f, name:v})}
                placeholder="Ej: Validación base hospitales NE — Q2 2026"/>
            </Field>
            <Field label="Instrucciones / introducción">
              <Textarea value={f.intro} onChange={(v)=>setF({...f, intro:v})} rows={2}
                placeholder="Texto que verá el encuestado al abrir la encuesta."/>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Segmento destino">
                <Select value={f.segment} onChange={(v)=>setF({...f, segment:v})}
                  options={[
                    {value:'todos',label:'Todos los contactos'},
                    {value:'publicos',label:'Hospitales públicos'},
                    {value:'privados',label:'Hospitales privados'},
                    {value:'clinicas',label:'Clínicas'},
                    {value:'cdmx',label:'Por ciudad: CDMX'},
                    {value:'mty',label:'Por ciudad: Monterrey'},
                  ]}/>
              </Field>
              <Field label="Fecha límite">
                <TextInput type="date" value={f.endDate} onChange={(v)=>setF({...f, endDate:v})}/>
              </Field>
            </div>
          </section>

          <section className="bg-card hairline rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[12.5px] font-semibold">Preguntas · {f.questions.length}</h3>
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-muted hidden sm:flex items-center gap-1">
                  <Icon name="drag" size={11}/> Arrastra para reordenar
                </span>
                <Button size="sm" variant="outline" icon="plus" onClick={addQ}>Agregar</Button>
              </div>
            </div>
            <div className="space-y-2">
              {f.questions.map((q, i) => (
                <div key={q.id}
                  draggable
                  onDragStart={(e)=>onDragStart(e, i)}
                  onDragOver={(e)=>onDragOver(e, i)}
                  onDrop={(e)=>onDrop(e, i)}
                  onDragEnd={onDragEnd}
                  className={`hairline rounded-md p-2.5 bg-[#0D0D14] transition-all ${dragIdx===i?'opacity-40':''} ${overIdx===i&&dragIdx!==i?'drag-over':''}`}
                  style={{ cursor: dragIdx===i ? 'grabbing' : 'default' }}>
                  <div className="flex items-start gap-2">
                    <div className="cursor-grab active:cursor-grabbing text-muted hover:text-ink pt-1.5 shrink-0" title="Arrastra para reordenar">
                      <Icon name="drag" size={14}/>
                    </div>
                    <div className="w-5 h-5 rounded bg-panel hairline text-[10px] flex items-center justify-center shrink-0 mt-1 tabular-nums">{i+1}</div>
                    <div className="flex-1 space-y-2">
                      <TextInput value={q.label} onChange={(v)=>updateQ(q.id,{label:v})}
                        placeholder="Escribe la pregunta…"/>
                      <div className="flex flex-wrap gap-1">
                        {[
                          {id:'text',label:'Texto libre'},
                          {id:'multi',label:'Opción múltiple'},
                          {id:'scale',label:'Escala 1–5'},
                          {id:'yesno',label:'Sí / No'},
                          {id:'number',label:'Número'},
                        ].map(t => (
                          <button key={t.id} onClick={()=>updateQ(q.id,{type:t.id, options: t.id==='multi'?(q.options||['']) : []})}
                            className={`px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors
                              ${q.type===t.id?'bg-purple2 text-white':'hairline text-muted hover:text-ink'}`}>
                            {t.label}
                          </button>
                        ))}
                      </div>

                      {q.type === 'multi' && (
                        <div className="space-y-1.5 pl-1">
                          {(q.options||[]).map((opt, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="w-3 h-3 rounded-sm hairline shrink-0"/>
                              <TextInput value={opt} onChange={(v)=>updateOption(q.id, idx, v)} placeholder={`Opción ${idx+1}`}/>
                              <button onClick={()=>removeOption(q.id, idx)} className="text-muted hover:text-ink p-1"><Icon name="x" size={12}/></button>
                            </div>
                          ))}
                          <button onClick={()=>addOption(q.id)} className="text-[10.5px] text-purple2 hover:underline">+ agregar opción</button>
                        </div>
                      )}
                    </div>
                    {f.questions.length > 1 && (
                      <button onClick={()=>removeQ(q.id)} className="text-muted hover:text-[#EF4444] p-1 shrink-0"><Icon name="x" size={14}/></button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="col-span-12 lg:col-span-5">
          <div className="sticky top-4 bg-card hairline rounded-lg p-4">
            <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium mb-2.5">Previsualización</div>
            <div className="bg-[#0D0D14] hairline rounded-md p-3.5">
              <div className="text-[14.5px] font-semibold">{f.name || 'Título de la campaña'}</div>
              <div className="text-[11.5px] text-muted mt-1">{f.intro || 'Introducción / instrucciones…'}</div>
              <div className="mt-3 space-y-3">
                {f.questions.map((q, i) => (
                  <div key={q.id}>
                    <div className="text-[11.5px] font-medium">
                      <span className="text-muted mr-1">{i+1}.</span>
                      {q.label || <span className="text-muted italic">Pregunta sin título</span>}
                    </div>
                    <div className="mt-1.5">
                      {q.type==='text'   && <div className="w-full h-7 rounded hairline bg-panel"/>}
                      {q.type==='number' && <div className="w-24 h-7 rounded hairline bg-panel"/>}
                      {q.type==='yesno'  && (
                        <div className="flex gap-2">
                          <div className="px-3 py-1.5 rounded hairline text-[11px]">Sí</div>
                          <div className="px-3 py-1.5 rounded hairline text-[11px]">No</div>
                        </div>
                      )}
                      {q.type==='scale' && (
                        <div className="flex gap-1.5">
                          {[1,2,3,4,5].map(n => <div key={n} className="w-6 h-6 rounded hairline flex items-center justify-center text-[10.5px] text-muted">{n}</div>)}
                        </div>
                      )}
                      {q.type==='multi' && (
                        <div className="space-y-1">
                          {(q.options||[]).filter(o=>o).map((o,idx) => (
                            <div key={idx} className="flex items-center gap-2 text-[11.5px]">
                              <span className="w-3 h-3 rounded-sm hairline"/> {o}
                            </div>
                          ))}
                          {(q.options||[]).filter(o=>o).length===0 && <div className="text-[10.5px] text-muted italic">sin opciones</div>}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function segmentLabel(s) {
  return {
    todos:'Todos los contactos',
    publicos:'Hospitales públicos',
    privados:'Hospitales privados',
    clinicas:'Clínicas y consultorios',
    cdmx:'CDMX', mty:'Monterrey'
  }[s] || s;
}

// ── Survey Fill View (campo / móvil) ─────────────────────
function SurveyFillView({ survey, state, dispatch, onBack }) {
  const [contactId, setContactId] = useStateSv('');
  const [contactName, setContactName] = useStateSv('');
  const [contactTitle, setContactTitle] = useStateSv('');
  const [answers, setAnswers] = useStateSv({});
  const [submitted, setSubmitted] = useStateSv(false);

  const hospitals = [...state.contacts].sort((a, b) => {
    if (a.validado === null && b.validado !== null) return -1;
    if (a.validado !== null && b.validado === null) return 1;
    return (a.institution || '').localeCompare(b.institution || '');
  });

  const byCity = {};
  hospitals.forEach(h => {
    if (!byCity[h.city]) byCity[h.city] = [];
    byCity[h.city].push(h);
  });

  const selectedContact = state.contacts.find(c => c.id === contactId);
  const setAnswer = (qid, val) => setAnswers(prev => ({ ...prev, [qid]: val }));

  const answeredCount = survey.questions.filter(q => {
    const v = answers[q.id];
    return v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);
  }).length;
  const pct = Math.round(100 * answeredCount / survey.questions.length);
  const canSubmit = contactId !== '';

  const submit = () => {
    const response = {
      id: 'r' + Date.now(),
      contactId,
      respondedAt: new Date().toISOString().slice(0, 10),
      durationMins: null,
      answers,
    };
    dispatch({
      type: 'ADD_SURVEY_RESPONSE',
      surveyId: survey.id,
      contactId,
      response,
      validado: answers['q1'] === 'Sí' ? true : answers['q1'] === 'No' ? false : null,
      contactName:  contactName.trim()  || null,
      contactTitle: contactTitle.trim() || null,
    });
    setSubmitted(true);
  };

  const reset = () => {
    setContactId(''); setContactName(''); setContactTitle('');
    setAnswers({}); setSubmitted(false);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-app flex flex-col items-center justify-center p-6 fade-in">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{background:'#10B981'}}>
          <Icon name="check" size={28} className="text-white"/>
        </div>
        <h2 className="text-[20px] font-semibold text-center">Visita registrada</h2>
        <p className="text-[13px] text-muted mt-1 text-center max-w-xs">{selectedContact?.institution}</p>
        <p className="text-[11px] text-muted mt-0.5 text-center">{answeredCount} de {survey.questions.length} preguntas respondidas</p>
        <div className="mt-6 w-full max-w-xs space-y-2">
          <Button variant="primary" onClick={reset} className="w-full justify-center">Registrar otra visita</Button>
          <Button variant="outline" onClick={onBack} className="w-full justify-center">Volver a encuestas</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app" style={{paddingBottom:'80px'}}>
      {/* Header sticky */}
      <div className="sticky top-0 z-20 bg-panel hairline-b px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="text-muted hover:text-ink p-1 rounded shrink-0">
          <Icon name="chevron" size={18} className="rotate-180"/>
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold truncate">Registro de visita</div>
          <div className="text-[10px] text-muted truncate">{survey.name}</div>
        </div>
        <div className="text-[11px] text-muted tabular-nums shrink-0">{answeredCount}/{survey.questions.length}</div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-[#0D0D14]">
        <div className="h-full transition-all duration-300" style={{width: pct+'%', background:'#7C3AED'}}/>
      </div>

      <div className="px-4 py-5 max-w-lg mx-auto space-y-4">

        {/* Hospital selector */}
        <div className="bg-card hairline rounded-xl p-4 space-y-3">
          <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Establecimiento visitado</div>
          <div className="relative">
            <select
              value={contactId}
              onChange={e => setContactId(e.target.value)}
              className="w-full bg-[#0D0D14] hairline rounded-lg px-3 py-3.5 text-[13px] appearance-none focus-ring"
            >
              <option value="">— Seleccionar hospital / clínica —</option>
              {Object.entries(byCity).sort(([a],[b])=>a.localeCompare(b)).map(([city, list]) => (
                <optgroup key={city} label={'📍 ' + city}>
                  {list.map(h => (
                    <option key={h.id} value={h.id}>
                      {h.validado === true ? '✓ ' : h.validado === false ? '✗ ' : ''}{h.institution}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted">
              <Icon name="chevronDown" size={14}/>
            </div>
          </div>

          {selectedContact && (
            <div className="bg-[#0D0D14] hairline rounded-lg p-3 space-y-1">
              {selectedContact.address && <div className="text-[11.5px] text-muted">📍 {selectedContact.address}</div>}
              {selectedContact.phone   && <div className="text-[11.5px] text-muted">📞 {selectedContact.phone}</div>}
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <Chip color={selectedContact.validado === null ? '#8888AA' : selectedContact.validado ? '#10B981' : '#EF4444'}>
                  {selectedContact.validado === null ? 'Sin validar' : selectedContact.validado ? 'Validado' : 'No existe'}
                </Chip>
                <Chip color="#8888AA">{selectedContact.city}</Chip>
                {selectedContact.nivelAtencion && <Chip color="#3B82F6">{selectedContact.nivelAtencion}</Chip>}
              </div>
            </div>
          )}
        </div>

        {/* Datos del contacto */}
        <div className="bg-card hairline rounded-xl p-4 space-y-3">
          <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Persona contactada <span className="normal-case text-[10px]">(opcional)</span></div>
          <Field label="Nombre completo">
            <TextInput value={contactName} onChange={setContactName} placeholder="Nombre del contacto de ventas"/>
          </Field>
          <Field label="Puesto">
            <TextInput value={contactTitle} onChange={setContactTitle} placeholder="Director médico, Jefe de compras…"/>
          </Field>
        </div>

        {/* Preguntas */}
        <div className="bg-card hairline rounded-xl p-4 space-y-6">
          <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Preguntas del censo</div>
          {survey.questions.map((q, i) => (
            <FillQuestion key={q.id} index={i+1} question={q}
              value={answers[q.id]} onChange={v => setAnswer(q.id, v)}/>
          ))}
        </div>

      </div>

      {/* Botones fijos en la parte baja */}
      <div className="fixed bottom-0 left-0 right-0 z-20 bg-panel hairline-t px-4 py-3 flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1 justify-center">Cancelar</Button>
        <Button variant="primary" onClick={submit} disabled={!canSubmit} className="flex-1 justify-center">
          Guardar visita
        </Button>
      </div>
    </div>
  );
}

// ── Pregunta individual en formulario de campo ────────────
function FillQuestion({ index, question, value, onChange }) {
  return (
    <div>
      <div className="flex items-start gap-2.5 mb-2.5">
        <div className="w-6 h-6 rounded-md bg-[#0D0D14] hairline flex items-center justify-center text-[10px] text-muted shrink-0 mt-0.5 tabular-nums">{index}</div>
        <div className="text-[13px] font-medium leading-snug flex-1">{question.label}</div>
      </div>
      <div className="ml-8">
        {question.type === 'yesno' && (
          <div className="flex gap-2">
            {['Sí','No'].map(opt => (
              <button key={opt} type="button" onClick={() => onChange(opt)}
                className="flex-1 py-3.5 rounded-xl text-[15px] font-semibold hairline transition-all"
                style={{
                  background: value === opt ? (opt==='Sí' ? '#10B981' : '#EF4444') : 'transparent',
                  color:      value === opt ? '#fff' : '#8888AA',
                  borderColor:value === opt ? (opt==='Sí' ? '#10B981' : '#EF4444') : '#2A2A45',
                }}>
                {opt}
              </button>
            ))}
          </div>
        )}
        {question.type === 'text' && (
          <Textarea value={value||''} onChange={onChange} rows={2} placeholder="Escribe aquí…"/>
        )}
        {question.type === 'number' && (
          <TextInput type="number" value={value||''} onChange={onChange} placeholder="0"/>
        )}
        {question.type === 'scale' && (
          <div className="flex gap-1.5">
            {[1,2,3,4,5].map(n => (
              <button key={n} type="button" onClick={() => onChange(n)}
                className="flex-1 h-12 rounded-xl text-[16px] font-semibold hairline transition-all"
                style={{
                  background:  value===n ? '#7C3AED' : 'transparent',
                  color:       value===n ? '#fff' : '#8888AA',
                  borderColor: value===n ? '#7C3AED' : '#2A2A45',
                }}>
                {n}
              </button>
            ))}
          </div>
        )}
        {question.type === 'multi' && (
          <MultiSelectDropdown
            options={question.options||[]}
            value={Array.isArray(value) ? value : []}
            onChange={onChange}
            placeholder="Seleccionar opciones…"
          />
        )}
      </div>
    </div>
  );
}

// ── Dropdown de selección múltiple ────────────────────────
function MultiSelectDropdown({ options, value, onChange, placeholder }) {
  const [open, setOpen] = useStateSv(false);
  const toggle = (opt) => {
    const next = value.includes(opt) ? value.filter(v => v !== opt) : [...value, opt];
    onChange(next);
  };
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="w-full text-left bg-[#0D0D14] hairline rounded-lg px-3 py-3.5 text-[13px] flex items-center justify-between gap-2 focus-ring">
        <span className={value.length > 0 ? 'text-ink' : 'text-muted'}>
          {value.length > 0
            ? value.length === 1 ? value[0] : `${value.length} opciones seleccionadas`
            : placeholder}
        </span>
        <Icon name="chevronDown" size={14} className="text-muted shrink-0"/>
      </button>

      {open && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-panel hairline rounded-xl shadow-2xl overflow-hidden" style={{maxHeight:'280px', display:'flex', flexDirection:'column'}}>
          <div className="overflow-y-auto flex-1">
            {options.map(opt => (
              <button key={opt} type="button" onClick={() => toggle(opt)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[#1f1f33] hairline-b last:border-b-0">
                <div className="w-5 h-5 rounded hairline shrink-0 flex items-center justify-center"
                  style={{
                    background:  value.includes(opt) ? '#7C3AED' : 'transparent',
                    borderColor: value.includes(opt) ? '#7C3AED' : '#2A2A45',
                  }}>
                  {value.includes(opt) && <Icon name="check" size={11} className="text-white"/>}
                </div>
                <span className="text-[13px] leading-snug">{opt}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setOpen(false)}
            className="hairline-t w-full py-3 text-[12px] font-semibold text-purple2 hover:bg-[#1f1f33]">
            Listo · {value.length} seleccionado{value.length !== 1 ? 's' : ''}
          </button>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { Surveys });
