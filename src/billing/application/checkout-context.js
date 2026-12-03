const scalar = value => typeof value === 'string' ? value : '';
export function safeNext(value) {
  const next = scalar(value);
  return next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') && !/[\r\n]/.test(next)
    && !/^\/(login|register|forgot-password|reset-password)(?:[/?#]|$)/.test(next) ? next : '';
}
export function checkoutContext(query = {}) {
  const next = safeNext(query.next);
  const nested = next.split('?')[0] === '/billing' ? new URLSearchParams(next.split('?')[1] || '') : new URLSearchParams();
  const requested = scalar(query.plan) || nested.get('plan');
  return {
    plan: ['basic','pro'].includes(requested) ? requested : null,
    period: (scalar(query.period) || nested.get('period')) === 'year' ? 'year' : 'month',
  };
}
export function billingLocation(query = {}) {
  const {plan,period} = checkoutContext(query);
  return {path:'/billing',query:{plan:plan || 'basic',period,...(['es','en'].includes(query.lang) ? {lang:query.lang} : {})}};
}
export function accessQuery(query = {}, company = false) {
  const checkout = checkoutContext(query);
  return {
    role: company || checkout.plan ? 'coordinator' : 'cargo-client',
    ...(company || checkout.plan ? {account:'company'} : {}),
    ...(checkout.plan ? {plan:checkout.plan,period:checkout.period} : {}),
    ...(safeNext(query.next) ? {next:safeNext(query.next)} : {}),
    ...(['es','en'].includes(query.lang) ? {lang:query.lang} : {}),
  };
}
