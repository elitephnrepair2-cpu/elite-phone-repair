// @vitest-environment jsdom
import React from 'react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
const mocks=vi.hoisted(()=>({getKioskPair:vi.fn(),submitKiosk:vi.fn(),unlockKiosk:vi.fn(),finishStaffReturn:vi.fn()}));
vi.mock('../services/kioskDeviceService',()=>mocks);
import PairedKiosk from '../components/PairedKiosk';
const pair={deviceId:'demo-device',deviceSecret:'a'.repeat(64),location:'Houston',expiresAt:'2099-01-01T00:00:00Z'};
beforeEach(()=>{vi.clearAllMocks();mocks.getKioskPair.mockReturnValue(pair);mocks.submitKiosk.mockResolvedValue({ok:true});});
afterEach(cleanup);
it('submits a Houston intake and immediately clears customer identity and marketing consent',async()=>{
 render(<PairedKiosk location="Houston"/>);
 fireEvent.change(screen.getByLabelText(/Full Name/),{target:{value:'Sample Customer'}});
 fireEvent.change(screen.getByLabelText('Phone Number *'),{target:{value:'4095551212'}});
 fireEvent.change(screen.getByLabelText(/Device Brand/),{target:{value:'Apple'}});
 fireEvent.change(screen.getByLabelText(/Device Model/),{target:{value:'iPhone 12'}});
 fireEvent.change(screen.getByLabelText(/How did you hear/),{target:{value:'Google'}});
 fireEvent.change(screen.getByLabelText(/What type of repair/),{target:{value:'Screen'}});
 fireEvent.click(screen.getByRole('button',{name:'Submit Ticket'}));
 await screen.findByText('Thank You!');
 expect(mocks.submitKiosk).toHaveBeenCalledWith(pair,expect.objectContaining({name:'Sample Customer',requestId:expect.any(String)}));
 expect((screen.getByLabelText(/Full Name/) as HTMLInputElement).value).toBe('');
 expect((screen.getByLabelText('Phone Number *') as HTMLInputElement).value).toBe('');
});
it('returning to the dashboard always opens the server PIN gate, not a local default PIN',async()=>{
 render(<PairedKiosk location="Houston"/>);fireEvent.click(screen.getByRole('button',{name:'Return to staff dashboard'}));
 expect(screen.getByRole('dialog')).toBeTruthy();expect(mocks.unlockKiosk).not.toHaveBeenCalled();
 mocks.unlockKiosk.mockRejectedValue(new Error('Wrong PIN'));
 fireEvent.change(screen.getByLabelText('Return PIN'),{target:{value:'938271'}});
 fireEvent.click(screen.getByRole('button',{name:'Unlock dashboard'}));
 await waitFor(()=>expect(mocks.unlockKiosk).toHaveBeenCalledWith(pair,'938271'));
 expect((await screen.findAllByText('Wrong PIN')).length).toBeGreaterThan(0);expect((screen.getByLabelText('Return PIN') as HTMLInputElement).value).toBe('');
});
it('an unpaired iPad cannot submit a customer record',()=>{
 mocks.getKioskPair.mockReturnValue(null);render(<PairedKiosk location="Houston"/>);
 expect((screen.getByRole('button',{name:'Submit Ticket'}) as HTMLButtonElement).disabled).toBe(true);
});
it('expired pairing blocks intake and offers password recovery instead of a broken PIN loop',()=>{
 mocks.getKioskPair.mockReturnValue({...pair,expiresAt:'2020-01-01T00:00:00Z'});
 render(<PairedKiosk location="Houston"/>);
 expect((screen.getByRole('button',{name:'Submit Ticket'}) as HTMLButtonElement).disabled).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'Sign in to pair this iPad again'}));
 expect(screen.getByLabelText('Email')).toBeTruthy();
 expect(screen.queryByLabelText('Return PIN')).toBeNull();
 expect(mocks.unlockKiosk).not.toHaveBeenCalled();
});
it.each([['PlayStation','PS5 Slim (Digital Edition)'],['Xbox','Series X (Disc Edition)']])('saves the selected %s console model',async(brand,model)=>{
 render(<PairedKiosk location="Houston"/>);
 fireEvent.change(screen.getByLabelText(/Full Name/),{target:{value:'Console Customer'}});
 fireEvent.change(screen.getByLabelText('Phone Number *'),{target:{value:'4095551212'}});
 fireEvent.change(screen.getByLabelText(/Device Brand/),{target:{value:brand}});
 fireEvent.change(screen.getByLabelText(/Device Model/),{target:{value:model}});
 fireEvent.change(screen.getByLabelText(/How did you hear/),{target:{value:'Google'}});
 fireEvent.change(screen.getByLabelText(/What type of repair/),{target:{value:'HDMI Repair'}});
 fireEvent.click(screen.getByRole('button',{name:'Submit Ticket'}));
 await screen.findByText('Thank You!');
 expect(mocks.submitKiosk).toHaveBeenCalledWith(pair,expect.objectContaining({deviceBrand:brand,deviceModel:model,device:`${brand} ${model}`,repairCategory:'HDMI Repair'}));
});
it('narrows console repairs and clears the selection when switching device brands',()=>{
 render(<PairedKiosk location="Houston"/>);
 const brand=screen.getByLabelText(/Device Brand/);
 const repair=screen.getByLabelText(/What type of repair/) as HTMLSelectElement;
 fireEvent.change(brand,{target:{value:'PlayStation'}});
 fireEvent.change(screen.getByLabelText(/Device Model/),{target:{value:'PS5 Slim (Disc Edition)'}});
 expect(Array.from(repair.options).map(option=>option.value)).toEqual(['','HDMI Repair','Cleaning','Other']);
 fireEvent.change(repair,{target:{value:'HDMI Repair'}});
 fireEvent.change(brand,{target:{value:'Apple'}});
 expect(repair.value).toBe('');
 expect(Array.from(repair.options).map(option=>option.value)).toContain('Screen');
 expect(Array.from(repair.options).map(option=>option.value)).not.toContain('HDMI Repair');
 fireEvent.change(repair,{target:{value:'Screen'}});
 fireEvent.change(brand,{target:{value:'Xbox'}});
 expect(repair.value).toBe('');
 expect(Array.from(repair.options).map(option=>option.value)).toEqual(['','HDMI Repair','Cleaning','Other']);
});
