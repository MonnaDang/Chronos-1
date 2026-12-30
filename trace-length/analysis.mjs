// KiCad PCB extraction and pad-to-pad copper path measurements.
const SNAP_MM = 0.004;

function expression(text) {
    const stack = [];
    let root;
    for (const token of text.matchAll(/"(?:\\[\s\S]|[^"\\])*"|[()]|[^\s()"]+/g)) {
        const value = token[0];
        if (value === '(') {
            const item = [];
            if (stack.length) stack.at(-1).push(item);
            else if (root) throw new Error('Expected one KiCad PCB expression.');
            else root = item;
            stack.push(item);
        } else if (value === ')') {
            if (!stack.length) throw new Error('Unexpected closing parenthesis.');
            stack.pop();
        } else if (stack.length) {
            stack.at(-1).push(value[0] === '"' ? value.slice(1, -1).replace(/\\(["\\])/g, '$1') : value);
        } else throw new Error('Expected a KiCad PCB expression.');
    }
    if (stack.length || root?.[0] !== 'kicad_pcb') throw new Error('Select a complete .kicad_pcb file.');
    return root;
}

const children = (node, key) => node.filter(item => Array.isArray(item) && item[0] === key);
const child = (node, key) => node.find(item => Array.isArray(item) && item[0] === key);
const field = (node, key) => child(node, key)?.[1];
const vector = (node, key) => child(node, key)?.slice(1).map(Number);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const entries = object => Object.entries(object);
const copper = layer => /^(F|B|In\d+)\.Cu$/.test(layer);
const pointKey = (p, layer) => layer + ':' + p.map(n => n.toFixed(6)).join(',');
const padKey = (ref, pin) => ref + '.' + pin;

export function parseBoard(raw, source) {
    const root = expression(raw);
    const numericNets = new Map(children(root, 'net').map(n => [n[1], n[2]]));
    const netName = (node) => {
        const net = child(node, 'net');
        return net?.[2] ?? numericNets.get(net?.[1]) ?? net?.[1] ?? '';
    };
    const layers = child(root, 'layers').slice(1).map(layer => layer[1]).filter(copper);
    let z = 0;
    let depths = Object.fromEntries(children(child(child(root, 'setup') ?? [], 'stackup') ?? [], 'layer').flatMap(layer => {
        const thickness = Number(field(layer, 'thickness') ?? 0);
        const type = field(layer, 'type');
        const result = type === 'copper' ? [[layer[1], z + thickness / 2]] : [];
        if (['copper', 'prepreg', 'core'].includes(type)) z += thickness;
        return result;
    }));
    const estimatedStackup = layers.some(layer => !(layer in depths)) || new Set(Object.values(depths)).size < layers.length;
    if (estimatedStackup) {
        const thickness = Number(field(child(root, 'general') ?? [], 'thickness'));
        if (!(thickness > 0) || layers.length < 2) throw new Error('The PCB needs copper layers and a board thickness.');
        depths = Object.fromEntries(layers.map((layer, i) => [layer, thickness * i / (layers.length - 1)]));
    }

    const parts = Object.fromEntries([...children(root, 'footprint'), ...children(root, 'module')].flatMap(fp => {
        const props = new Map(children(fp, 'property').map(p => [p[1], p[2]]));
        const legacy = new Map(children(fp, 'fp_text').map(p => [p[1], p[2]]));
        const ref = props.get('Reference') ?? legacy.get('reference');
        if (!ref) return [];
        const [x, y, a = 0] = vector(fp, 'at') ?? [0, 0, 0];
        const angle = a * Math.PI / 180;
        const pads = Object.fromEntries(children(fp, 'pad').filter(p => p[1] && child(p, 'at')).map(p => {
            const [px, py, ap = 0] = vector(p, 'at');
            return [p[1], {
                xy: [x + Math.cos(angle) * px + Math.sin(angle) * py,
                     y - Math.sin(angle) * px + Math.cos(angle) * py],
                angle: ap,
                size: vector(p, 'size') ?? [0, 0],
                shape: p[3],
                through: p[2] === 'thru_hole',
                layers: child(p, 'layers')?.slice(1) ?? [],
                net: netName(p),
                name: field(p, 'pinfunction') ?? '',
            }];
        }));
        return [[ref, {value: props.get('Value') ?? legacy.get('value') ?? '', pads}]];
    }));
    const tracks = Object.create(null);
    for (const track of [...children(root, 'segment'), ...children(root, 'arc')]) {
        const net = netName(track);
        if (!net) continue;
        (tracks[net] ??= []).push({
            a: vector(track, 'start'), b: vector(track, 'end'), mid: vector(track, 'mid'),
            layer: field(track, 'layer'), width: Number(field(track, 'width')),
        });
    }
    const vias = Object.create(null);
    for (const via of children(root, 'via')) {
        const net = netName(via);
        if (net) (vias[net] ??= []).push({
            xy: vector(via, 'at'), diameter: Number(field(via, 'size')), layers: child(via, 'layers')?.slice(1) ?? [],
        });
    }
    const outline = [];
    for (const item of root.filter(x => Array.isArray(x) && field(x, 'layer') === 'Edge.Cuts')) {
        const a = vector(item, 'start');
        const b = vector(item, 'end');
        if (item[0] === 'gr_rect' && a && b) {
            const corners = [a, [b[0], a[1]], b, [a[0], b[1]]];
            corners.forEach((p, i) => outline.push({a: p, b: corners[(i+1)%4]}));
        } else if (['gr_line', 'gr_arc'].includes(item[0]) && a && b) outline.push({a, b, mid: vector(item, 'mid')});
    }
    return {source, layers, depths, estimatedStackup, parts, tracks, vias, outline};
}

export function arcGeometry(a, mid, b) {
    if (!mid) return null;
    const ax = mid[0]-a[0], ay = mid[1]-a[1];
    const bx = b[0]-a[0], by = b[1]-a[1];
    const d = 2 * (ax*by - ay*bx);
    if (Math.abs(d) < 1e-12) return null;
    const aa = ax*ax + ay*ay, bb = bx*bx + by*by;
    const center = [a[0]+(by*aa-ay*bb)/d, a[1]+(ax*bb-bx*aa)/d];
    const theta = p => Math.atan2(p[1]-center[1], p[0]-center[0]);
    const tau = 2*Math.PI;
    const forward = (x, y) => (y-x+tau)%tau;
    const start = theta(a), end = theta(b), middle = theta(mid);
    const reverse = forward(start, middle) > forward(start, end);
    const radius = distance(center, a);
    return {center, start, end, reverse, radius, length: radius*(reverse ? forward(end, start) : forward(start, end))};
}

function padOnLayer(pad, layer) {
    return pad.through || pad.layers.includes('*.Cu') || pad.layers.includes(layer);
}

function padContains(pad, xy) {
    const angle=pad.angle*Math.PI/180;
    const dx=xy[0]-pad.xy[0],dy=xy[1]-pad.xy[1];
    const x=Math.cos(angle)*dx-Math.sin(angle)*dy;
    const y=Math.sin(angle)*dx+Math.cos(angle)*dy;
    const w=pad.size[0]/2+SNAP_MM, h=pad.size[1]/2+SNAP_MM;
    return pad.shape==='circle' ? Math.hypot(x/w,y/h)<=1 : Math.abs(x)<=w && Math.abs(y)<=h;
}

function buildGraph(board, net) {
    const graph = new Map();
    const points = new Map();
    function point(xy, layer) {
        const key = pointKey(xy, layer);
        if (!points.has(key)) points.set(key, {key, xy, layer});
        return points.get(key);
    }
    function link(a, b, xy, z, shape) {
        if (a === b) return;
        const edge = {xy, z, shape};
        for (const [from, to] of [[a,b],[b,a]]) {
            if (!graph.has(from)) graph.set(from, new Map());
            const neighbors = graph.get(from);
            const prior = neighbors.get(to);
            if (!prior || prior.xy+prior.z > xy+z) neighbors.set(to, edge);
        }
    }
    const traces = (board.tracks[net] ?? []).map(t => ({...t, u: point(t.a,t.layer), v: point(t.b,t.layer)}));
    const pads=entries(board.parts).flatMap(([ref,part])=>entries(part.pads)
        .filter(([,pad])=>pad.net===net).map(([pin,pad])=>({ref,pin,pad})));
    // A straight trunk can pass under a pad without ending there.
    for (const {pad} of pads) {
        for (const t of traces) {
            if (t.mid || !padOnLayer(pad,t.layer) || [t.a,t.b].some(xy=>padContains(pad,xy))) continue;
            const dx=t.b[0]-t.a[0],dy=t.b[1]-t.a[1];
            const span=dx*dx+dy*dy;
            if (!span) continue;
            const f=((pad.xy[0]-t.a[0])*dx+(pad.xy[1]-t.a[1])*dy)/span;
            if (f<=0 || f>=1) continue;
            const xy=[t.a[0]+f*dx,t.a[1]+f*dy];
            if (padContains(pad,xy) && distance(pad.xy,xy)<=SNAP_MM) point(xy,t.layer);
        }
    }
    for (const via of board.vias[net] ?? []) {
        const [first,last] = via.layers.map(layer => board.depths[layer]).sort((a,b) => a-b);
        const lands = board.layers.filter(l => board.depths[l]>=first && board.depths[l]<=last).map(l => point(via.xy,l));
        for (const land of lands) {
            for (const end of points.values()) {
                if (end.layer !== land.layer) continue;
                const gap=distance(land.xy,end.xy);
                if (gap<=via.diameter/2+SNAP_MM) link(land.key,end.key,gap,0,{a:land.xy,b:end.xy,layer:land.layer});
            }
        }
        for (let i=1;i<lands.length;i++) {
            const a=lands[i-1], b=lands[i];
            link(a.key,b.key,0,board.depths[b.layer]-board.depths[a.layer],{via:via.xy,layer:a.layer,toLayer:b.layer});
        }
    }

    for (const t of traces) {
        const length=distance(t.a,t.b);
        if (t.mid || length<=SNAP_MM) {
            link(t.u.key,t.v.key,arcGeometry(t.a,t.mid,t.b)?.length ?? length,0,{a:t.a,b:t.b,mid:t.mid,layer:t.layer});
            continue;
        }
        const dx=t.b[0]-t.a[0],dy=t.b[1]-t.a[1];
        const cuts=[{p:t.u,f:0},{p:t.v,f:1}];
        for (const p of points.values()) {
            if (p.layer!==t.layer) continue;
            const f=((p.xy[0]-t.a[0])*dx+(p.xy[1]-t.a[1])*dy)/(length*length);
            if (f>SNAP_MM/length && f<1-SNAP_MM/length && distance(p.xy,[t.a[0]+f*dx,t.a[1]+f*dy])<=SNAP_MM) cuts.push({p,f});
        }
        cuts.sort((a,b)=>a.f-b.f);
        for (let i=1;i<cuts.length;i++) {
            const a=cuts[i-1],b=cuts[i];
            link(a.p.key,b.p.key,(b.f-a.f)*length,0,{a:a.p.xy,b:b.p.xy,layer:t.layer});
        }
    }

    const sorted=[...points.values()].sort((a,b)=>a.xy[0]-b.xy[0]);
    for (let i=0;i<sorted.length;i++) {
        const a=sorted[i];
        for (let j=i+1;j<sorted.length && sorted[j].xy[0]-a.xy[0]<=SNAP_MM;j++) {
            const b=sorted[j];
            const gap=distance(a.xy,b.xy);
            if (a.layer===b.layer && gap<=SNAP_MM) link(a.key,b.key,gap,0,{a:a.xy,b:b.xy,layer:a.layer});
        }
    }

    for (const {ref,pin,pad} of pads) {
        for (const p of points.values()) {
            if (!graph.has(p.key) || !padOnLayer(pad,p.layer) || !padContains(pad,p.xy)) continue;
            link(p.key,padKey(ref,pin),distance(p.xy,pad.xy),0,{a:p.xy,b:pad.xy,layer:p.layer});
        }
    }
    return graph;
}

function shortest(graph, from, to) {
    const queue=new Set([from]), previous=new Map(), best=new Map([[from,0]]);
    while (queue.size) {
        let next, lowest=Infinity;
        for (const node of queue) if (best.get(node)<lowest) { next=node;lowest=best.get(node); }
        queue.delete(next);
        if (next===to) {
            const path=[];
            while (next!==from) {
                const step=previous.get(next);
                path.push(step.edge);
                next=step.from;
            }
            return path.reverse();
        }
        for (const [key,edge] of graph.get(next) ?? []) {
            const cost=lowest+edge.xy+edge.z;
            if (cost<(best.get(key)??Infinity)) {
                best.set(key,cost);
                previous.set(key,{from:next,edge});
                queue.add(key);
            }
        }
    }
    return null;
}

function padAt(board, endpoint) {
    const [ref,pin]=endpoint.split(':');
    return board.parts[ref]?.pads[pin];
}

function sameNetPad(board, endpoint, component) {
    const net=padAt(board, endpoint)?.net;
    const matches=entries(board.parts[component]?.pads ?? {}).filter(([,pad])=>net && pad.net===net);
    if (matches.length!==1) throw new Error(endpoint+' does not identify a unique pad on '+component+'.');
    return component+':'+matches[0][0];
}

function oneLeg(board, a, b, cache) {
    const net=padAt(board,a)?.net;
    if (!net || net!==padAt(board,b)?.net) throw new Error(a+' and '+b+' do not share a net.');
    if (!cache.has(net)) cache.set(net,buildGraph(board,net));
    const path=shortest(cache.get(net),a.replace(':','.'),b.replace(':','.'));
    if (!path) throw new Error('No continuous copper for '+a+' → '+b+'.');
    return {a,b,net,xy:path.reduce((s,e)=>s+e.xy,0),z:path.reduce((s,e)=>s+e.z,0),geometry:path.map(e=>e.shape)};
}

function side(board, pairs, cache) {
    const legs=pairs.map(([a,b])=>oneLeg(board,a,b,cache));
    const xy=legs.reduce((s,p)=>s+p.xy,0), z=legs.reduce((s,p)=>s+p.z,0);
    return {legs,xy,z,length:xy+z};
}

function ebazTerminals(board, connector, ball) {
    const [,header,pin]=connector.match(/^D([123])\.(\d+)$/) ?? [];
    if (!header) throw new Error('Cannot match DATA connector position '+connector+'.');
    const start='DATA'+header+':'+pin, end='U31:'+ball;
    const a=padAt(board,start)?.net, b=padAt(board,end)?.net;
    const matches=entries(board.parts).filter(([ref,p])=>a && b && ref.startsWith('R') &&
        entries(p.pads).length===2 && Object.values(p.pads).some(x=>x.net===a) && Object.values(p.pads).some(x=>x.net===b));
    if (matches.length!==1) throw new Error(start+' to '+end+' needs one identifiable series resistor.');
    const [ref, part]=matches[0];
    const from=ref+':'+entries(part.pads).find(([,p])=>p.net===a)[0];
    const to=ref+':'+entries(part.pads).find(([,p])=>p.net===b)[0];
    return {resistor:ref,value:part.value,legs:[[start,from],[to,end]]};
}

export const buses = [
    {id:'fx2', label:'FX2 GPIF', frequency:48, width:8, component:'U8', connector:'D3', prefix:'DQ'},
    {id:'a', label:'ADC A', frequency:65, width:12, component:'U4', connector:'D1', prefix:'ADC_A_D'},
    {id:'b', label:'ADC B', frequency:65, width:12, component:'U5', connector:'D2', prefix:'ADC_B_D'},
];

export function isMatchingLane(lane) {
    return lane.kind==='data' || (lane.bus==='fx2' && lane.kind==='control');
}

export function validateBoard(board, role) {
    const required=role==='chronos' ? ['A1','U4','U5','U8','U9'] : ['DATA1','DATA2','DATA3','U31'];
    const missing=required.filter(ref=>!board.parts[ref]);
    if (missing.length) throw new Error('This does not look like the '+(role==='chronos'?'Chronos-1':'EBAZ4205')+' PCB. Missing '+missing.join(', ')+'.');
}

export function analyzeBoards(chronos, ebaz) {
    validateBoard(chronos,'chronos');
    validateBoard(ebaz,'ebaz');
    const cCache=new Map(), eCache=new Map();
    const connectorPads=entries(chronos.parts.A1.pads);
    const detect=net=>connectorPads.find(([,p])=>p.net.split('/').at(-1)===net)?.[0];
    function lane(bus, label, net, kind, explicitLegs) {
        const result={bus:bus.id,label,net,kind};
        try {
            const connector=detect(net);
            if (!connector || !connector.startsWith(bus.connector+'.')) throw new Error('Expected '+net+' on '+bus.connector+'.');
            result.connector=connector;
            const ball=chronos.parts.A1.pads[connector].name.match(/GPIO_([A-Z]+\d+)(?:_|$)/)?.[1];
            if (!ball) throw new Error('A1.'+connector+' does not identify a Zynq ball.');
            result.ball=ball;
            const terminal='A1:'+connector;
            const pairs=explicitLegs ? [...explicitLegs,['R52:2',terminal]] : [[sameNetPad(chronos,terminal,bus.component),terminal]];
            result.chronos=side(chronos,pairs,cCache);
            if (isMatchingLane(result)) {
                const pads=pairs[0].map(endpoint=>{
                    const [ref,pin]=endpoint.split(':');
                    return chronos.parts[ref].pads[pin].xy;
                });
                result.carrierMinimum=distance(...pads);
            }
            const module=ebazTerminals(ebaz,connector,ball);
            result.resistor=module.resistor;
            result.resistorValue=module.value;
            result.ebaz=side(ebaz,module.legs,eCache);
            result.total=result.chronos.length+result.ebaz.length;
        } catch (error) {
            result.issue=error.message;
        }
        return result;
    }
    return buses.flatMap(bus=>{
        const list=Array.from({length:bus.width},(_,bit)=>lane(bus,bus.id==='fx2'?'FD'+bit:'D'+bit,bus.prefix+bit,'data'));
        if (bus.id==='fx2') {
            for (const net of ['Write_En#','Read_En#','Write_Ready','Read_Ready']) list.push(lane(bus,net,net,'control'));
            list.push(lane(bus,'CLKOUT','CLKOUT','clock',[['U9:18','R52:1']]));
            const feedback={bus:bus.id,label:'IFCLK feedback',net:'IFCLK',kind:'clock',carrierOnly:true};
            try {
                feedback.chronos=side(chronos,[['U9:16','R53:1'],['R53:2','U8:20']],cCache);
                feedback.total=feedback.chronos.length;
            } catch(error) { feedback.issue=error.message; }
            list.push(feedback);
        } else list.push(lane(bus,'ADC clock','ADC_'+bus.id.toUpperCase()+'_CLK','clock'));
        return list;
    });
}

const rangeValues = [25, 50, 100, 499];
const rangeContacts = [10, 3, 8, 5];
const rangeSuffixes = [0, 2, 1, 3];

const analogPaths = {
    'DUT and excitation': [
        ['DDS reconstruction to source amp', ['U6:21','L1:1'], ['L1:2','L2:1'], ['L2:2','L3:1'], ['L3:2','U14:3']],
        ['Source amp to K4 common 1', ['U14:6','K4:4']],
        ['Source amp to K4 common 2', ['U14:6','K4:9']],
        ...rangeValues.map((ohms,i)=>{
            const resistor='RS'+rangeSuffixes[i];
            return [ohms+' Ω source branch', ['K4:'+rangeContacts[i],resistor+':1'], [resistor+':2','J2:1']];
        }),
        ['DUT high sense', ['J2:1','U1:3']],
        ['DUT low sense', ['J4:1','U2:3']],
    ],
    'Voltage channel': [
        ['High-side buffer to U12+', ['U1:6','R15:1'], ['R15:2','R20:1'], ['R20:2','U12:8']],
        ['Low-side buffer to U12−', ['U2:6','R17:1'], ['R17:2','R21:1'], ['R21:2','U12:1']],
        ['ADC A VINA', ['U12:5','R29:1'], ['R29:2','U4:46']],
        ['ADC A VINB', ['U12:4','R30:2'], ['R30:1','U4:47']],
    ],
    'Current and feedback': [
        ['DUT low to TIA summing node', ['J4:1','U26:2']],
        ['DUT low to virtual-ground buffer', ['J4:1','U3:3']],
        ['K5 common 1 to summing node', ['K5:4','U26:2']],
        ['K5 common 2 to summing node', ['K5:9','U26:2']],
        ...rangeValues.map((ohms,i)=>{
            const resistor='RREF'+rangeSuffixes[i];
            return [ohms+' Ω TIA feedback branch', ['U26:6',resistor+':2'], [resistor+':1','K5:'+rangeContacts[i]]];
        }),
        ['TIA output to U11+', ['U26:6','R4:1'], ['R4:2','R18:2'], ['R18:1','U11:8']],
        ['Virtual ground to U11−', ['U3:6','R14:1'], ['R14:2','R19:1'], ['R19:2','U11:1']],
        ['ADC B VINA', ['U11:5','R27:1'], ['R27:2','U5:46']],
        ['ADC B VINB', ['U11:4','R28:2'], ['R28:1','U5:47']],
    ],
};

export function analyzeAnalog(board) {
    const cache=new Map();
    return entries(analogPaths).flatMap(([group,paths])=>paths.map(([label,...pairs])=>{
        const result={
            bus:'afe',net:label,kind:'analog',group,label,pairs,
            from:pairs[0][0],to:pairs.at(-1)[1],
            through:pairs.slice(1).map(([a])=>a.split(':')[0]),
        };
        const legs=[];
        for (const [a,b] of pairs) {
            try {
                legs.push(oneLeg(board,a,b,cache));
            } catch (error) {
                result.issue=[result.issue,error.message].filter(Boolean).join(' ');
            }
        }
        const xy=legs.reduce((sum,leg)=>sum+leg.xy,0);
        const z=legs.reduce((sum,leg)=>sum+leg.z,0);
        if (legs.length) result.chronos={legs,xy,z,length:xy+z};
        if (!result.issue) result.total=xy+z;
        return result;
    }));
}

export function carrierPlan(rows, strategy, routingMargin) {
    const data=rows.filter(isMatchingLane);
    let skew=null;
    if (data.length && data.every(lane=>Number.isFinite(lane.chronos?.length))) {
        const sorted=[...data].sort((a,b)=>a.chronos.length-b.chronos.length);
        const shortest=sorted[0], longest=sorted.at(-1);
        skew={distance:longest.chronos.length-shortest.chronos.length,shortest,longest};
    }
    if (strategy==='clock') {
        const clock=rows.find(lane=>lane.kind==='clock' && !lane.carrierOnly);
        return {skew,target:Number.isFinite(clock?.total)?clock.total:null};
    }
    if (!skew || !data.every(lane=>Number.isFinite(lane.total))) return {skew,target:null};
    const longestTotal=Math.max(...data.map(lane=>lane.total));
    if (strategy==='lengthen') return {skew,target:longestTotal,projectedSpread:0};
    const minimumTotals=data.map(lane=>lane.ebaz.length+lane.carrierMinimum);
    const floor=Math.max(...minimumTotals);
    const shortestTotal=Math.min(...data.map(lane=>lane.total));
    const withMargin=Math.max(...data.map((lane,i)=>Math.min(lane.total,minimumTotals[i]+routingMargin)));
    const target=Math.min(longestTotal,Math.ceil(Math.max(shortestTotal,withMargin)));
    return {skew,target,floor,shorteningOnly:floor<=shortestTotal,
        projectedSpread:strategy==='only-shorten'?target-shortestTotal:0};
}

export function budget(rows, frequency, allowance, psPerMm, basis='period') {
    const data=rows.filter(isMatchingLane);
    const measured=data.filter(lane=>Number.isFinite(lane.total)).sort((a,b)=>a.total-b.total);
    const shortest=measured[0], longest=measured.at(-1);
    const complete=measured.length===data.length && measured.length>0;
    const target=longest?.total ?? null;
    const spread=longest ? longest.total-shortest.total : null;
    const periodNs=1000/frequency;
    const baseLength=basis==='length' ? (complete?target:null) : periodNs*1000/psPerMm;
    const tolerance=basis==='fixed' ? allowance : baseLength===null ? null : baseLength*allowance/100;
    const failing=new Set(complete ? measured.filter(lane=>target-lane.total>tolerance) : []);
    return {
        target,spread,tolerance,complete,failing,shortest,longest,
        periodNs,allowanceNs:tolerance===null ? null : tolerance*psPerMm/1000,
        minimumPercent:complete && basis!=='fixed' ? (baseLength>0 ? 100*spread/baseLength : 0) : null,
        remaining:complete ? tolerance-spread : null,
    };
}
