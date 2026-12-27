// @vitest-environment jsdom
import React from 'react';
import {expect,it,vi} from 'vitest';
import {render,screen,fireEvent,within} from '@testing-library/react';
import TechnicianNotes from '../components/TechnicianNotes';
vi.mock('../supabaseClient',()=>({supabase:{from:()=>({select:()=>({eq:()=>({order:async()=>({data:['Screen replaced','Private comment'].map((body,id)=>({body,id,author_name:'Tech',created_at:'2026-01-01T18:00:00Z'}))})})})})}}));
it('prints only selected notes and checks the itemized total',async()=>{
 const {container}=render(<TechnicianNotes ticketId="example" staffName="Tech" price={100}/>);
 const print=vi.spyOn(window,'print').mockImplementation(()=>{});
 const boxes=await screen.findAllByRole('checkbox');
 fireEvent.click(boxes[0]);
 const copy=within(container.querySelector('.hidden') as HTMLElement);
 expect(copy.getByText('Screen replaced')).toBeTruthy();
 expect(copy.queryByText('Private comment')).toBeNull();
 const button=screen.getByText('Print reimbursement copy') as HTMLButtonElement;
 for(const [i,work,amount] of [[1,'Parts','70.25'],[2,'Labor','29.75']]){
  fireEvent.click(screen.getByText('+ Add charge'));
  fireEvent.change(screen.getByLabelText('Work performed '+i),{target:{value:work}});
  fireEvent.change(screen.getByLabelText('Price '+i),{target:{value:amount}});
  expect(button.disabled).toBe(i===1);
 }
 expect(copy.getByText('$100.00')).toBeTruthy();
 fireEvent.click(button);
 expect(print).toHaveBeenCalledOnce();
});
