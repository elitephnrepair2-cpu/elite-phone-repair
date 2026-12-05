// @vitest-environment jsdom
import React from 'react';
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {FrontDeskPortal} from '../components/FrontDeskPortal';
afterEach(cleanup);
it('previews the latest repair note, switches to the selected day, and still opens the customer',()=>{
 const customer={id:'customer',name:'Sample Person',phone:'4095551212',created_at:'2026-11-01T12:00:00Z'};
 const onSelectCustomer=vi.fn();
 const props:any={customers:[customer],tickets:[
  {id:'old',customer_id:'customer',device:'PS5',created_at:'2026-11-01T18:00:00Z',problem_description:'HDMI port damaged'},
  {id:'new',customer_id:'customer',device:'Xbox',created_at:'2026-11-02T18:00:00Z',problem_description:'Console shuts off'},
 ],currentLocation:'Houston',selectedCustomerId:null,onSelectCustomer};
 render(<FrontDeskPortal {...props}/>);
 expect(screen.getByText('Console shuts off')).toBeTruthy();
 expect(screen.queryByText('HDMI port damaged')).toBeNull();
 fireEvent.change(screen.getByLabelText(/Came in on/),{target:{value:'2026-11-01'}});
 expect(screen.getByText('HDMI port damaged')).toBeTruthy();
 expect(screen.queryByText('Console shuts off')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:/Sample Person/}));
 expect(onSelectCustomer).toHaveBeenCalledWith(customer);
});
