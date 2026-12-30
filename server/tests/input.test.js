const {sanitizeString}=require('../src/utils/validation');
it('strips control characters from submitted identity fields',()=>{
 expect(sanitizeString(' A\nB\t ')).toBe('AB');
});
