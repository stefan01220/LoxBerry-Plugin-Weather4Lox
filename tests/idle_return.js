function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// Runs idle-return.js with a simulated clock and returns the page.
function openPage(search) {
  var page = { now: 0, listeners: {}, timers: {}, location: { search: search } };
  var next = 1;
  function listen(type, handler) { page.listeners[type] = handler; }
  new Function('location', 'document', 'window', 'setTimeout', 'clearTimeout', idleSource)(
    page.location, { addEventListener: listen }, { addEventListener: listen },
    function(handler, ms) { page.timers[next] = { at: page.now + ms, run: handler }; return next++; },
    function(id) { delete page.timers[id]; });
  page.wait = function(seconds) {
    page.now += seconds * 1000;
    Object.keys(page.timers).forEach(function(id) {
      var timer = page.timers[id];
      if (timer.at <= page.now) { delete page.timers[id]; timer.run(); }
    });
    return page.location.href;
  };
  return page;
}

function runTests() {
  var count = 0;
  var target = 'loxone://ms?mac=504F94A1B2C3&loc=home';
  function check(condition, message) { assert(condition, message); count++; }

  ['504F94A1B2C3', '504f94a1b2c3', '50:4F:94:A1:B2:C3', '50%3A4F%3A94%3AA1%3AB2%3AC3', '50-4F-94-A1-B2-C3'].forEach(function(mac) {
    var page = openPage('?lang=de&timeout=30&mac=' + mac);
    check(page.wait(29) === undefined, mac + ': not before the timeout');
    check(page.wait(1) === target, mac + ': opens the app');
  });

  ['touchstart', 'touchmove', 'mousedown', 'mousemove', 'wheel', 'keydown', 'pageshow'].forEach(function(type) {
    var page = openPage('?mac=504F94A1B2C3&timeout=30');
    page.wait(20);
    page.listeners[type]();
    check(page.wait(20) === undefined, type + ': restarts the timeout');
    check(page.wait(10) === target, type + ': opens the app afterwards');
    delete page.location.href;
    check(page.wait(1000) === undefined, type + ': opens the app only once');
    page.listeners[type]();
    check(page.wait(30) === target, type + ': starts again with the next interaction');
  });

  ['', '?lang=de', '?mac=504F94A1B2C3', '?timeout=&mac=504F94A1B2C3',
    '?timeout=9&mac=504F94A1B2C3', '?timeout=0&mac=504F94A1B2C3', '?timeout=-30&mac=504F94A1B2C3',
    '?timeout=86401&mac=504F94A1B2C3', '?timeout=30s&mac=504F94A1B2C3', '?mytimeout=30&mymac=504F94A1B2C3'].forEach(function(search) {
    var page = openPage(search);
    check(Object.keys(page.listeners).length === 0 && page.wait(100000) === undefined, search + ': stays inactive');
  });

  // Without a valid Miniserver the app opens where it was left, never anything else.
  ['?timeout=30', '?timeout=30&mac=', '?timeout=30&mac=504F94A1B2',
    '?timeout=30&mac=504F94A1B2C3%26usr%3Dx', '?timeout=30&mac=https%3A%2F%2Fexample.com',
    '?timeout=30&mac=javascript:alert(1)'].forEach(function(search) {
    var page = openPage(search);
    check(page.wait(29) === undefined, search + ': not before the timeout');
    check(page.wait(1) === 'loxone://', search + ': opens only the app');
  });

  // webpage.html passes only these two parameters on to the theme.
  [['', ''], ['?timeout=60', '&timeout=60'], ['?timeout=60&mac=504F94A1B2C3', '&timeout=60&mac=504F94A1B2C3'],
    ['?mode=x&mac=50%3A4F%3A94%3AA1%3AB2%3AC3&lang=y&timeout=60', '&mac=50%3A4F%3A94%3AA1%3AB2%3AC3&timeout=60'],
    ['?timeout="><script>&mac=//example.com', '']].forEach(function(entry) {
    var page = { location: { search: entry[0] } };
    new Function('window', redirectSource)(page);
    check(page.location.href === './ocean.theme.html?lang=de' + entry[1], 'redirect with ' + entry[0]);
  });
  return Promise.resolve(count);
}
