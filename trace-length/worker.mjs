import {analyzeAnalog,analyzeBoards,parseBoard,validateBoard} from './analysis.mjs?v=afe';

let reference;
let referenceFile='./baseline.json';
let active;
let queue=Promise.resolve();

function boardView(board, refs) {
    return {
        source:board.source, revision:board.revision, sha256:board.sha256, outline:board.outline,
        estimatedStackup:board.estimatedStackup,
        parts:Object.fromEntries(Object.entries(board.parts).filter(([ref])=>refs.has(ref))),
    };
}

async function processRequest({action,role,file,layout}) {
    if (action==='init') referenceFile=layout==='r0p5'?'./r0p5.json':'./baseline.json';
    if (!reference) {
        const response=await fetch(referenceFile,{cache:'no-cache'});
        if (!response.ok) throw new Error('Could not load the reference layouts.');
        reference=await response.json();
        active={...reference};
    }
    let next=active;
    if (action==='replace') {
        if (!['chronos','ebaz'].includes(role)) throw new Error('Choose which layout to replace.');
        const bytes=await file.arrayBuffer();
        const board=parseBoard(new TextDecoder().decode(bytes),file.name);
        validateBoard(board,role);
        if (crypto.subtle) {
            const digest=await crypto.subtle.digest('SHA-256',bytes);
            board.sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
        }
        next={...active,[role]:board};
    } else if (action==='reset') next={...reference};

    const lanes=analyzeBoards(next.chronos,next.ebaz);
    const analog=analyzeAnalog(next.chronos);
    active=next;
    const chronosRefs=new Set(['A1','U4','U5','U8','U9','R52','R53']);
    const analogRefs=new Set(analog.flatMap(route=>route.pairs.flat().map(terminal=>terminal.split(':')[0])));
    const ebazRefs=new Set(['U31','DATA1','DATA2','DATA3',...lanes.map(lane=>lane.resistor).filter(Boolean)]);
    postMessage({lanes,analog,boards:{
        chronos:boardView(active.chronos,chronosRefs),
        analog:boardView(active.chronos,analogRefs),
        ebaz:boardView(active.ebaz,ebazRefs),
    }});
}

self.onmessage=event=>{
    queue=queue.then(()=>processRequest(event.data)).catch(error=>postMessage({error:error.message}));
};
