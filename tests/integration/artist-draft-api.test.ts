import {beforeEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const mocks=vi.hoisted(()=>({identity:vi.fn(),insertDraft:vi.fn(),updateDraft:vi.fn(),updateLive:vi.fn(),draft:vi.fn()}));
vi.mock('server-only',()=>({}));vi.mock('@/lib/auth',()=>({getIdentity:mocks.identity}));vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
import {POST} from '@/app/api/artist/profile/route';
const owner='11111111-1111-4111-8111-111111111111';const artistId='22222222-2222-4222-8222-222222222222';
const request=(body:unknown)=>new NextRequest('https://kayalami.vercel.app/api/artist/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
beforeEach(()=>{
  vi.clearAllMocks();mocks.draft.mockResolvedValue({data:null,error:null});
  mocks.insertDraft.mockReturnValue({select:()=>({single:async()=>({data:{id:artistId,artist_id:artistId,state:'draft',version:1},error:null})})});
  const liveQuery={eq:()=>liveQuery,maybeSingle:async()=>({data:{id:artistId,slug:'artista',status:'published',image_url:null,cover_url:null},error:null})};
  const draftQuery={eq:()=>draftQuery,maybeSingle:mocks.draft};
  mocks.identity.mockResolvedValue({user:{id:owner},isStaff:false,supabase:{from:(table:string)=>table==='artists'?{select:()=>liveQuery,update:mocks.updateLive}:{select:()=>draftQuery,insert:mocks.insertDraft,update:mocks.updateDraft}}});
});
describe('artist draft API',()=>{
  it('saves an incomplete draft without replacing or unpublishing the approved profile',async()=>{
    const response=await POST(request({name:'',biography:'',specialty:'',location:'',public_consent:true,submit:false}));
    expect(response.status).toBe(200);expect(mocks.updateLive).not.toHaveBeenCalled();expect(mocks.insertDraft).toHaveBeenCalledWith(expect.objectContaining({artist_id:artistId,owner_id:owner,state:'draft',name:''}));
  });
  it('queues a complete submission separately from the approved version',async()=>{
    const response=await POST(request({name:'Nome revisto',biography:'Uma biografia completa para revisão.',specialty:'Música',location:'Maputo',public_consent:true,submit:true}));
    expect(response.status).toBe(200);expect(mocks.updateLive).not.toHaveBeenCalled();expect(mocks.insertDraft).toHaveBeenCalledWith(expect.objectContaining({state:'pending_review',name:'Nome revisto'}));
  });
  it('refuses submission of an incomplete profile before any draft write',async()=>{
    const response=await POST(request({name:'',biography:'',specialty:'',location:'',public_consent:false,submit:true}));
    expect(response.status).toBe(400);expect(mocks.insertDraft).not.toHaveBeenCalled();expect(mocks.updateLive).not.toHaveBeenCalled();
  });
  it('protects a newer draft from a stale browser tab',async()=>{
    mocks.draft.mockResolvedValue({data:{id:artistId,version:3},error:null});
    const response=await POST(request({name:'',biography:'',specialty:'',location:'',public_consent:true,submit:false,version:1}));
    expect(response.status).toBe(409);expect(mocks.insertDraft).not.toHaveBeenCalled();expect(mocks.updateDraft).not.toHaveBeenCalled();
  });
  it('rejects cross-site saves before checking the session',async()=>{
    const response=await POST(new NextRequest('https://kayalami.vercel.app/api/artist/profile',{method:'POST',headers:{origin:'https://other.example.invalid'},body:'{}'}));
    expect(response.status).toBe(403);expect(mocks.identity).not.toHaveBeenCalled();
  });
});
