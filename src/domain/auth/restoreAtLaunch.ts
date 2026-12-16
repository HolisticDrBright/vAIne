import type {AuthService, SessionRestoreOutcome} from './authService';

export async function restoreAtLaunch(service:Pick<AuthService,'restoreSession'>):Promise<SessionRestoreOutcome>{
  const failed:SessionRestoreOutcome={kind:'failed',failure:'service_unavailable',message:'Your account could not be restored. You’re using guest mode. Open Account to sign in again.'};
  let timer:ReturnType<typeof setTimeout>|undefined;
  const deadline=new Promise<SessionRestoreOutcome>(resolve=>{
    timer=setTimeout(()=>resolve(failed),5000);
  });
  try {
    return await Promise.race([service.restoreSession(),deadline]);
  } catch {
    return failed;
  } finally {
    clearTimeout(timer);
  }
}
