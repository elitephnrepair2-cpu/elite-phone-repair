// @vitest-environment jsdom
import React from 'react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const mocks=vi.hoisted(()=>({getKioskPair:vi.fn(),pairKiosk:vi.fn(),startKiosk:vi.fn(),forgetKiosk:vi.fn()}));
vi.mock('../services/kioskDeviceService',()=>mocks);
import KioskSetupDialog from '../components/KioskSetupDialog';
const pair={deviceId:'test',deviceSecret:'test',location:'Houston',expiresAt:'2099-01-01T00:00:00Z'};
beforeEach(()=>{vi.clearAllMocks();mocks.pairKiosk.mockResolvedValue(pair);mocks.startKiosk.mockResolvedValue(undefined);});
afterEach(cleanup);
it('re-pairs an expired device instead of retrying its rejected credentials',async()=>{
 mocks.getKioskPair.mockReturnValue({...pair,expiresAt:'2020-01-01T00:00:00Z'});
 render(<KioskSetupDialog location="Houston" onClose={()=>{}}/>);
 expect(screen.getByRole('status').textContent).toContain('expired');
 fireEvent.change(screen.getByLabelText('Create return PIN'),{target:{value:'123456'}});
 fireEvent.change(screen.getByLabelText('Confirm PIN'),{target:{value:'123456'}});
 fireEvent.click(screen.getByRole('button',{name:'Pair this iPad & start check-in'}));
 await waitFor(()=>expect(mocks.startKiosk).toHaveBeenCalledWith(pair));
 expect(mocks.pairKiosk).toHaveBeenCalledWith('Houston','123456');
});
it('retains a new pairing if starting handoff fails, so retry does not register twice',async()=>{
 mocks.getKioskPair.mockReturnValue(null);
 mocks.startKiosk.mockRejectedValueOnce(new Error('Try again'));
 render(<KioskSetupDialog location="Houston" onClose={()=>{}}/>);
 fireEvent.change(screen.getByLabelText('Create return PIN'),{target:{value:'123456'}});
 fireEvent.change(screen.getByLabelText('Confirm PIN'),{target:{value:'123456'}});
 fireEvent.click(screen.getByRole('button',{name:'Pair this iPad & start check-in'}));
 await screen.findByText('Try again');
 fireEvent.click(screen.getByRole('button',{name:'Start customer check-in'}));
 await waitFor(()=>expect(mocks.startKiosk).toHaveBeenCalledTimes(2));
 expect(mocks.pairKiosk).toHaveBeenCalledTimes(1);
});
