import {arcGeometry,budget,buses,carrierPlan,isMatchingLane} from './analysis.mjs?v=clock-target';

const $=id=>document.getElementById(id);
const fmt=(number,digits=2)=>Number.isFinite(number)?number.toFixed(digits):'—';
const text=(id,value)=>{ $(id).textContent=value; };
const laneId=lane=>lane.bus+':'+lane.net;
const getPad=(board,terminal)=>{
    const [ref,pin]=terminal.split(':');
    return board.parts[ref]?.pads[pin];
};

function samples(shape) {
    if (shape.via) return [shape.via];
    const arc=arcGeometry(shape.a,shape.mid,shape.b);
    if (!arc) return [shape.a,shape.b];
    const tau=2*Math.PI;
    const span=arc.reverse ? -(arc.start-arc.end+tau)%tau : (arc.end-arc.start+tau)%tau;
    const angles=[arc.start,arc.end];
    for (const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]) {
        const phase=arc.reverse ? (arc.start-angle+tau)%tau : (angle-arc.start+tau)%tau;
        if (phase<=Math.abs(span)) angles.push(angle);
    }
    return angles.map(angle=>[arc.center[0]+arc.radius*Math.cos(angle),arc.center[1]+arc.radius*Math.sin(angle)]);
}

function bounds(points) {
    if (!points.length) return null;
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}

const palette={front:'#5ce1df',inner:'#ffc36e',back:'#bd9bff',bridge:'#f4ed9a'};
const layerColor=layer=>layer==='F.Cu'?palette.front:layer==='B.Cu'?palette.back:palette.inner;

class BoardCanvas {
    constructor(role) {
        this.role=role;
        this.canvas=$(role+'-canvas');
        this.canvas.title='Drag to pan. Click to focus, then scroll or use + and − to zoom.';
        this.ctx=this.canvas.getContext('2d');
        this.zoom=1;
        this.pan=[0,0];
        this.mode='board';
        this.board=null;
        this.active=null;
        this.routes=[];
        this.showBus=true;
        new ResizeObserver(()=>this.redraw()).observe(this.canvas);
        this.canvas.addEventListener('wheel',event=>{
            if (document.activeElement!==this.canvas && !event.ctrlKey) return;
            event.preventDefault();
            this.zoomAt(Math.exp(-event.deltaY/500),[event.offsetX,event.offsetY]);
        },{passive:false});
        this.canvas.addEventListener('pointerdown',event=>{
            this.canvas.focus({preventScroll:true});
            this.drag=[event.clientX,event.clientY];
            this.canvas.setPointerCapture(event.pointerId);
        });
        this.canvas.addEventListener('pointermove',event=>{
            if (!this.drag) return;
            this.pan[0]+=event.clientX-this.drag[0];
            this.pan[1]+=event.clientY-this.drag[1];
            this.drag=[event.clientX,event.clientY];
            this.redraw();
        });
        for (const name of ['pointerup','pointercancel','lostpointercapture']) {
            this.canvas.addEventListener(name,()=>{ this.drag=null; });
        }
        this.canvas.addEventListener('keydown',event=>{
            const offsets={ArrowLeft:[24,0],ArrowRight:[-24,0],ArrowUp:[0,24],ArrowDown:[0,-24]};
            if (offsets[event.key]) {
                event.preventDefault();
                this.pan[0]+=offsets[event.key][0];
                this.pan[1]+=offsets[event.key][1];
                this.redraw();
            } else if (['+','=','-'].includes(event.key)) {
                event.preventDefault();
                this.zoomAt(event.key==='-'?0.8:1.25,[this.width/2,this.height/2]);
            } else if (event.key==='0') {
                event.preventDefault();
                this.fit('board');
            }
        });
    }

    set(board,active,routes,showBus,fitMode) {
        this.board=board;
        this.active=active;
        this.routes=routes;
        this.showBus=showBus;
        if (fitMode) this.fit(fitMode);
        else this.redraw();
    }

    fit(mode) {
        this.mode=mode;
        this.pan=[0,0];
        this.zoom=1;
        this.redraw();
    }

    zoomAt(factor,point) {
        const next=Math.max(0.5,Math.min(12,this.zoom*factor));
        this.pan=this.pan.map((offset,i)=>{
            const center=(i?this.height:this.width)/2;
            return point[i]-center-(point[i]-center-offset)*next/this.zoom;
        });
        this.zoom=next;
        this.redraw();
    }

    annotate(p,label,color='#e5f0ef',dy=-7) {
        const {ctx}=this;
        const [x,y]=this.project(p);
        ctx.font='600 12px system-ui';
        const width=ctx.measureText(label).width;
        const left=Math.min(this.width-width-6,Math.max(5,x+7));
        const top=Math.max(15,Math.min(this.height-5,y+dy));
        ctx.fillStyle='#0e2024e8';
        ctx.fillRect(left-3,top-12,width+6,16);
        ctx.fillStyle=color;
        ctx.fillText(label,left,top);
    }

    stroke(shape) {
        const {ctx}=this;
        const arc=arcGeometry(shape.a,shape.mid,shape.b);
        ctx.beginPath();
        if (arc) {
            const [x,y]=this.project(arc.center);
            ctx.arc(x,y,arc.radius*this.scale,arc.start,arc.end,arc.reverse);
        } else {
            ctx.moveTo(...this.project(shape.a));
            ctx.lineTo(...this.project(shape.b));
        }
        ctx.stroke();
    }

    routesFor(lane) { return lane?.[this.role]?.legs ?? []; }

    renderLane(lane,highlight) {
        const {ctx}=this;
        const legs=this.routesFor(lane);
        ctx.lineCap='round';
        ctx.lineJoin='round';
        for (const leg of legs) {
            for (const shape of leg.geometry) {
                if (shape.via) continue;
                ctx.globalAlpha=highlight?1:0.2;
                ctx.strokeStyle=layerColor(shape.layer);
                ctx.lineWidth=highlight?2.5:1.3;
                this.stroke(shape);
            }
        }
        if (!highlight) { ctx.globalAlpha=1; return; }
        ctx.globalAlpha=1;
        for (const leg of legs) {
            const vias=new Set();
            for (const shape of leg.geometry) {
                if (!shape.via || vias.has(shape.via.join(','))) continue;
                vias.add(shape.via.join(','));
                const [x,y]=this.project(shape.via);
                ctx.strokeStyle='#f9f2db';
                ctx.fillStyle='#15282d';
                ctx.lineWidth=1.5;
                ctx.beginPath();
                ctx.arc(x,y,3.4,0,Math.PI*2);
                ctx.fill();
                ctx.stroke();
            }
        }
        for (let i=1;i<legs.length;i++) {
            if (legs[i-1].b.split(':')[0]!==legs[i].a.split(':')[0]) continue;
            const a=getPad(this.board,legs[i-1].b);
            const b=getPad(this.board,legs[i].a);
            if (!a || !b) continue;
            ctx.strokeStyle=palette.bridge;
            ctx.lineWidth=1.8;
            ctx.setLineDash([3,3]);
            this.stroke({a:a.xy,b:b.xy});
            ctx.setLineDash([]);
            const ref=legs[i].a.split(':')[0];
            const loc=[(a.xy[0]+b.xy[0])/2,(a.xy[1]+b.xy[1])/2];
            this.annotate(loc, ref+(ref===lane.resistor?' · '+lane.resistorValue:''),palette.bridge,-10);
        }
        if (legs.length) {
            for (const term of [legs[0].a,legs.at(-1).b]) {
                const pad=getPad(this.board,term);
                if (!pad) continue;
                const [x,y]=this.project(pad.xy);
                ctx.strokeStyle='#e8fafa';
                ctx.lineWidth=1.5;
                ctx.beginPath();
                ctx.arc(x,y,4.5,0,Math.PI*2);
                ctx.stroke();
                this.annotate(pad.xy,term.replace(':','.'),'#e5f0ef',17);
            }
        }
    }

    renderParts() {
        const {ctx}=this;
        for (const [ref,part] of Object.entries(this.board.parts)) {
            const resistor=ref.startsWith('R');
            if (resistor && this.active?.kind!=='analog') continue;
            const padding=resistor?0.22:0.7;
            const connector=ref==='A1' || ref.startsWith('DATA');
            const sets=ref==='A1'?[1,2,3].map(i=>Object.entries(part.pads).filter(([pin])=>pin.startsWith('D'+i+'.')).map(([,pad])=>pad))
                :[Object.values(part.pads)];
            for (const [i,pads] of sets.entries()) {
                const box=bounds(pads.map(p=>p.xy));
                if (!box) continue;
                const [x,y]=this.project([box[0]-padding,box[1]-padding]);
                const [right,bottom]=this.project([box[2]+padding,box[3]+padding]);
                ctx.fillStyle=connector?'#1a343b':'#172d33';
                ctx.strokeStyle='#385259';
                ctx.lineWidth=1;
                ctx.fillRect(x,y,right-x,bottom-y);
                ctx.strokeRect(x,y,right-x,bottom-y);
                ctx.fillStyle=connector?'#658187':'#4d6b72';
                for (const pad of pads) {
                    const [px,py]=this.project(pad.xy);
                    ctx.beginPath();
                    ctx.arc(px,py,Math.min(3,Math.max(0.7,pad.size[0]*this.scale/4)),0,Math.PI*2);
                    ctx.fill();
                }
                const label=ref==='A1'?'DATA'+(i+1):ref;
                if (x>0 && x<this.width-40 && y>15 && y<this.height) {
                    ctx.font='11px system-ui';
                    ctx.fillStyle='#8ca6a8';
                    ctx.fillText(label,x+2,y-4);
                }
            }
        }
    }

    redraw() {
        if (!this.board) return;
        const {canvas,ctx}=this;
        const ratio=window.devicePixelRatio||1;
        this.width=canvas.clientWidth;
        this.height=canvas.clientHeight;
        if (!this.width || !this.height) return;
        const w=Math.round(this.width*ratio), h=Math.round(this.height*ratio);
        if (canvas.width!==w || canvas.height!==h) { canvas.width=w;canvas.height=h; }
        ctx.setTransform(ratio,0,0,ratio,0,0);
        ctx.fillStyle='#0e2024';
        ctx.fillRect(0,0,this.width,this.height);
        const outline=this.board.outline.flatMap(samples);
        const allParts=Object.values(this.board.parts).flatMap(p=>Object.values(p.pads).map(a=>a.xy));
        const selected=this.routesFor(this.active).flatMap(leg=>leg.geometry.flatMap(samples));
        const group=this.mode==='group'
            ?this.routes.flatMap(lane=>this.routesFor(lane).flatMap(leg=>leg.geometry.flatMap(samples)))
            :[];
        const box=bounds(this.mode==='lane' && selected.length?selected:group.length?group:(outline.length?outline:allParts));
        if (!box) return;
        const fit=Math.min((this.width-50)/Math.max(4,box[2]-box[0]),(this.height-44)/Math.max(4,box[3]-box[1]));
        this.scale=fit*this.zoom;
        const center=[(box[0]+box[2])/2,(box[1]+box[3])/2];
        const offset=[this.width/2+this.pan[0],this.height/2+this.pan[1]];
        this.project=point=>point.map((coordinate,i)=>offset[i]+(coordinate-center[i])*this.scale);
        const grid=5*this.scale;
        if (grid>=10) {
            const [x,y]=this.project([0,0]);
            ctx.strokeStyle='#21373b';
            ctx.lineWidth=1;
            ctx.beginPath();
            for (let i=(x%grid+grid)%grid;i<this.width;i+=grid) { ctx.moveTo(i,0);ctx.lineTo(i,this.height); }
            for (let i=(y%grid+grid)%grid;i<this.height;i+=grid) { ctx.moveTo(0,i);ctx.lineTo(this.width,i); }
            ctx.stroke();
        }
        ctx.strokeStyle='#638c91';
        ctx.lineWidth=1.4;
        this.board.outline.forEach(shape=>this.stroke(shape));
        this.renderParts();
        if (this.showBus) for (const lane of this.routes) if (lane!==this.active) this.renderLane(lane,false);
        if (this.active) this.renderLane(this.active,true);
        const nice=[0.2,0.5,1,2,5,10,20,50].filter(mm=>mm*this.scale<=85).at(-1) ?? 0.1;
        const pixels=nice*this.scale;
        ctx.strokeStyle='#adcccf';
        ctx.lineWidth=1.2;
        ctx.beginPath();
        ctx.moveTo(13,this.height-13);
        ctx.lineTo(13+pixels,this.height-13);
        ctx.stroke();
        text(this.role+'-scale',nice+' mm scale');
    }
}

const views={chronos:new BoardCanvas('chronos'),ebaz:new BoardCanvas('ebaz')};
const useR0P5=new URLSearchParams(location.search).get('layout')==='r0p5';
let activeBus=useR0P5?'a':'fx2';
let selected;
let state;
const frequencies=Object.fromEntries(buses.map(bus=>[bus.id,bus.frequency]));
$('reference-layout').value=useR0P5?'r0p5':'baseline';
$('reference-layout').addEventListener('change',event=>{
    const url=new URL(location.href);
    if (event.target.value==='r0p5') url.searchParams.set('layout','r0p5');
    else url.searchParams.delete('layout');
    location.assign(url.href);
});
if (useR0P5) {
    $('budget-basis').value='fixed';
    $('frequency').value=frequencies.a;
}

function setStatus(message,error=false) {
    text('file-status',message);
    $('file-status').className=error?'error':'';
}

function routeRow(route,active) {
    const row=document.createElement('tr');
    const button=document.createElement('button');
    button.type='button';
    button.textContent=route.label;
    button.dataset.lane=laneId(route);
    button.setAttribute('aria-pressed',String(route===active));
    row.classList.toggle('selected',route===active);
    row.insertCell().append(button);
    return row;
}

function refreshAnalog(reset) {
    const group=$('analog-group').value;
    const routes=state.analog.filter(route=>!group || route.group===group);
    const active=routes.find(route=>laneId(route)===selected)??routes[0];
    selected=laneId(active);
    const complete=routes.filter(route=>Number.isFinite(route.total)).length;
    text('analog-count',complete+' of '+routes.length);
    text('analog-count-detail',complete===routes.length?'Chronos-1 PCB copper':(routes.length-complete)+' incomplete');
    for (const adc of ['A','B']) {
        const [a,b]=['VINA','VINB'].map(pin=>state.analog.find(route=>route.label==='ADC '+adc+' '+pin)?.total);
        const measured=Number.isFinite(a)&&Number.isFinite(b);
        text('analog-delta-'+adc.toLowerCase(),measured?fmt(Math.abs(a-b))+' mm':'—');
        text('analog-pair-'+adc.toLowerCase(),measured?'VINA '+fmt(a)+' mm · VINB '+fmt(b)+' mm':'Both input paths required');
    }

    const fragment=document.createDocumentFragment();
    const terminal=name=>name.replace(':','.');
    for (const route of routes) {
        const row=routeRow(route,active);
        const copper=route.chronos;
        const layers=[...new Set(copper?.legs.flatMap(leg=>leg.geometry.filter(shape=>!shape.via)
            .map(shape=>shape.layer))??[])];
        for (const value of [terminal(route.from),terminal(route.to),route.through.join(', ')||'—',layers.join(', ')||'—',
            fmt(copper?.xy),fmt(copper?.z),fmt(route.total)]) row.insertCell().textContent=value;
        if (route.issue) {
            row.cells[7].textContent='Incomplete';
            row.cells[7].className='issue';
            row.title=route.issue;
        }
        fragment.append(row);
    }
    $('analog-lanes').replaceChildren(fragment);
    const endpoints=terminal(active.from)+' → '+terminal(active.to);
    text('chronos-endpoints',endpoints);
    text('selected-summary',active.label+' · '+(active.issue??endpoints));
    const route=active.chronos;
    text('chronos-route',route
        ?fmt(route.xy)+' mm planar + '+fmt(route.z)+' mm vias'+(active.issue?' · Partial path':'')
        :'Route incomplete');
    views.chronos.set(state.boards.analog,active,routes,$('show-bus').checked,reset?'group':null);
}

function refresh(reset=false) {
    if (!state) return;
    const analog=activeBus==='afe';
    document.querySelector('main').classList.toggle('analog-mode',analog);
    for (const id of ['digital-settings','digital-metrics','digital-table','ebaz-view','ebaz-input']) $(id).hidden=analog;
    for (const id of ['analog-settings','analog-metrics','analog-table']) $(id).hidden=!analog;
    for (const button of $('bus-selector').querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.bus===activeBus));
    text('show-routes',analog?'Show other signal paths':'Show other bus lanes');
    text('fit-lane',analog?'Fit selected path':'Fit selected lane');
    text('fit-boards',analog?'Fit front end':'Fit boards');
    if (analog) {
        refreshAnalog(reset);
        return;
    }
    const rows=state.lanes.filter(lane=>lane.bus===activeBus);
    const gpif=activeBus==='fx2';
    const clockLength=gpif?rows.find(lane=>lane.net==='CLKOUT')?.total:undefined;
    if (!rows.some(lane=>laneId(lane)===selected)) {
        const candidates=rows.filter(lane=>isMatchingLane(lane) && Number.isFinite(lane.total)).sort((a,b)=>a.total-b.total);
        selected=laneId(candidates[0]??rows[0]);
    }
    const active=rows.find(lane=>laneId(lane)===selected);
    const frequency=$('frequency'), percent=$('percent'), limit=$('limit-mm'), velocity=$('velocity');
    const basis=$('budget-basis').value;
    const lengthBasis=basis==='length';
    const fixedBasis=basis==='fixed';
    percent.closest('label').hidden=fixedBasis;
    $('fixed-allowance').hidden=!fixedBasis;
    const allowance=fixedBasis?limit:percent;
    const valid=[frequency,allowance,velocity].every(el=>el.validity.valid && Number.isFinite(el.valueAsNumber));
    const metric=valid?budget(rows,frequency.valueAsNumber,allowance.valueAsNumber,velocity.valueAsNumber,basis):null;
    const strategy=$('routing-plan').value;
    const plan=carrierPlan(rows,strategy,2);
    const failCount=metric?.failing.size ?? 0;
    const pass=metric?.complete && failCount===0;
    text('allowance',Number.isFinite(metric?.tolerance)?fmt(metric.tolerance)+' mm':'—');
    text('allowance-detail',!metric?'Enter valid matching settings.':lengthBasis
        ?(metric.complete?percent.value+'% of '+fmt(metric.target)+' mm':'Complete routes required')
        :fixedBasis?'Fixed combined length difference':fmt(metric.allowanceNs,3)+' ns of '+fmt(metric.periodNs,3)+' ns');
    text('spread',metric?.complete?fmt(metric.spread)+' mm':'—');
    text('spread-detail',metric?.complete
        ?metric.shortest.label+' to '+metric.longest.label+' · ≈ '+fmt(metric.spread*velocity.valueAsNumber,1)+' ps'
        :valid?'Complete routes required':'Enter valid matching settings.');
    text('carrier-spread',plan.skew?fmt(plan.skew.distance)+' mm':'—');
    text('carrier-spread-detail',plan.skew
        ?plan.skew.shortest.label+' to '+plan.skew.longest.label+' on Chronos-1'
        :'Complete carrier routes required');
    const targetDetail=strategy==='clock'
        ?'Suggested carrier = '+fmt(plan.target)+' mm combined '+(gpif?'U9 CLKOUT':'ADC clock')+' − lane EBAZ length.'
        :strategy==='only-shorten'
        ?'Combined ceiling '+fmt(plan.target)+' mm · Projected combined skew '+fmt(plan.projectedSpread)+' mm.'
        :'Combined target '+fmt(plan.target)+' mm.';
    text('target-detail',plan.target===null?(strategy==='clock'?'Complete the clock route to calculate suggestions.':'Complete routes required for suggestions.')
        :targetDetail+' '+(plan.shorteningOnly===false
            ?'Exact matching by shortening alone falls below the '+fmt(plan.floor)+' mm geometric limit. '
            :'')+'The budget result uses the current routes.');
    $('clock-reference').hidden=!gpif;
    $('clock-offset-heading').hidden=!gpif;
    text('clock-reference',Number.isFinite(clockLength)
        ?'GPIF data and control clock reference · U9.18 to FPGA · '+fmt(clockLength)+' mm'
        :'Route CLKOUT from U9.18 to calculate the GPIF clock offsets.');
    text('verdict-label',fixedBasis?'Fixed distance check':lengthBasis?'Length-percentage check':'Clock-period check');
    text('verdict',!metric?'—':!metric.complete?'Incomplete':pass?'Within budget':'Over budget');
    $('verdict').className=!metric?.complete?'partial':pass?'pass':'fail';
    text('verdict-detail',!metric?'Enter valid matching settings.':!metric.complete
        ?rows.filter(lane=>isMatchingLane(lane) && lane.issue).length+' incomplete lanes'
        :pass?fmt(metric.remaining)+' mm margin'+(fixedBasis?'':' · '+fmt(metric.minimumPercent,3)+'% needed')
        :failCount+(failCount===1?' lane':' lanes')+' over limit · '+fmt(-metric.remaining)+' mm worst overage');

    const fragment=document.createDocumentFragment();
    for (const lane of rows) {
        const tr=routeRow(lane,active);
        const inGroup=isMatchingLane(lane);
        tr.classList.toggle('reference',!inGroup);
        const failed=metric?.failing.has(lane);
        tr.classList.toggle('over-budget',Boolean(failed));
        if (lane.issue) {
            const issue=tr.insertCell();
            issue.colSpan=gpif?10:9;
            issue.className='issue';
            issue.textContent=lane.issue;
        } else {
            const match=inGroup && plan.target!==null;
            const laneTarget=strategy==='only-shorten'?Math.min(plan.target,lane.total):plan.target;
            const change=match?laneTarget-lane.total:0;
            const result=!inGroup?'Reference':!metric?.complete?'—':failed
                ?'Over by '+fmt(metric.target-lane.total-metric.tolerance)+' mm':'Within';
            const offset=inGroup && Number.isFinite(clockLength)?lane.total-clockLength:null;
            for (const value of [
                lane.connector??'—',lane.ball??'—',lane.resistor?lane.resistor+' · '+lane.resistorValue:'—',
                fmt(lane.chronos?.length),fmt(lane.ebaz?.length),fmt(lane.total),
                ...(gpif?[offset===null?'—':(offset>0?'+':'')+fmt(offset)]:[]),
                match?fmt(laneTarget-lane.ebaz.length):'—',
                match?(Math.abs(change)<0.005?'Keep':(change<0?'Shorten ':'Add ')+fmt(Math.abs(change))):'—',
                result,
            ]) tr.insertCell().textContent=value;
        }
        fragment.append(tr);
    }
    $('lanes').replaceChildren(fragment);
    const carrierLegs=active.chronos?.legs;
    const endpoints=carrierLegs
        ?[carrierLegs[0].a,carrierLegs.at(-1).b].map(terminal=>terminal.replace(':','.')).join(' → ')
        :'—';
    text('chronos-endpoints',endpoints);
    text('selected-summary',active.label+' · '+(active.issue??(active.connector
        ?endpoints+' → '+active.ball
        :endpoints)));
    for (const [role,view] of Object.entries(views)) {
        const route=active[role];
        text(role+'-route',route
            ?fmt(route.xy)+' mm planar + '+fmt(route.z)+' mm vias'
            :active.issue?'Route incomplete':'Carrier-only path');
        view.set(state.boards[role],active,rows,$('show-bus').checked,reset?'board':null);
    }
}

const worker=new Worker(new URL('worker.mjs?v=r0p5',import.meta.url),{type:'module'});
worker.onerror=()=>setStatus('Could not start the layout checker. Serve the report over HTTP.' ,true);
worker.onmessage=({data})=>{
    if(data.error) { setStatus(data.error,true); return; }
    state=data;
    const selector=$('analog-group');
    const priorGroup=selector.value;
    selector.options.length=1;
    for (const group of new Set(data.analog.map(route=>route.group))) selector.add(new Option(group,group));
    if ([...selector.options].some(option=>option.value===priorGroup)) selector.value=priorGroup;
    for (const role of ['chronos','ebaz']) {
        const board=data.boards[role];
        text(role+'-source',board.source+(board.sha256?' · '+board.sha256.slice(0,12):''));
        $(role+'-source').title=board.sha256??board.source;
    }
    const failed=data.lanes.filter(lane=>lane.issue).length;
    const analogFailed=data.analog.filter(route=>route.issue).length;
    const estimated=Object.values(data.boards).some(board=>board.estimatedStackup);
    setStatus((data.lanes.length-failed)+' of '+data.lanes.length+' bus routes and '+
        (data.analog.length-analogFailed)+' of '+data.analog.length+' analog paths traced in your browser.'+
        (estimated?' Via depth uses evenly spaced copper layers where the stackup was missing.':'')+
        (failed||analogFailed?' Incomplete routes are listed in their tables.':''));
    refresh(true);
};
for (const role of ['chronos','ebaz']) $(role+'-file').addEventListener('change',event=>{
    const file=event.target.files[0];
    if (!file) return;
    setStatus('Reading '+file.name+'…');
    worker.postMessage({action:'replace',role,file});
    event.target.value='';
});
$('reset-files').addEventListener('click',()=>{
    setStatus('Restoring reference layouts…');
    worker.postMessage({action:'reset'});
});
$('bus-selector').addEventListener('click',event=>{
    const button=event.target.closest('button[data-bus]');
    if (!button || button.dataset.bus===activeBus) return;
    activeBus=button.dataset.bus;
    if (activeBus!=='afe') $('frequency').value=frequencies[activeBus];
    selected=undefined;
    refresh(true);
});
$('frequency').addEventListener('input',()=>{
    if ($('frequency').validity.valid) frequencies[activeBus]=$('frequency').valueAsNumber;
    refresh();
});
for (const id of ['percent','limit-mm','velocity']) $(id).addEventListener('input',()=>refresh());
for (const id of ['budget-basis','routing-plan']) $(id).addEventListener('change',()=>refresh());
$('analog-group').addEventListener('change',()=>{
    selected=undefined;
    refresh(true);
});
$('show-bus').addEventListener('change',()=>refresh());
$('fit-lane').addEventListener('click',()=>{
    views.chronos.fit('lane');
    if (activeBus!=='afe') views.ebaz.fit('lane');
});
$('fit-boards').addEventListener('click',()=>{
    views.chronos.fit(activeBus==='afe'?'group':'board');
    if (activeBus!=='afe') views.ebaz.fit('board');
});
for (const id of ['lanes','analog-lanes']) $(id).addEventListener('click',event=>{
    const button=event.target.closest('button[data-lane]');
    if (!button) return;
    selected=button.dataset.lane;
    refresh();
    [...$(id).querySelectorAll('button')].find(el=>el.dataset.lane===selected)?.focus({preventScroll:true});
});
worker.postMessage({action:'init',layout:useR0P5?'r0p5':'baseline'});
