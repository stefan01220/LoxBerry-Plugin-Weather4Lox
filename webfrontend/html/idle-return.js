// Returns to the Loxone app after a period without interaction, so that a wall
// tablet can turn off its screen again. Only active with both URL parameters:
//   timeout=SECONDS  10 to 86400
//   mac=MAC          serial number (MAC address) of the Miniserver, 12 hex digits
// The target is fixed on purpose: a free URL parameter would allow links that
// lead visitors of this page to any address.
(function() {
  function getParam(name) {
    var m = location.search.match(new RegExp('[?&]' + name + '=([^&]*)'));
    return m ? m[1] : '';
  }

  var timeout = getParam('timeout');
  var mac = getParam('mac').replace(/%3A|[:-]/gi, '');
  if (!/^\d{1,5}$/.test(timeout) || +timeout < 10 || +timeout > 86400) return;
  if (!/^[0-9a-f]{12}$/i.test(mac)) return;

  var timer;
  function restart() {
    clearTimeout(timer);
    // Runs once; the next interaction starts it again.
    timer = setTimeout(function() {
      location.href = 'loxone://ms?mac=' + mac.toUpperCase() + '&loc=home';
    }, timeout * 1000);
  }

  // Capture phase: elements that stop the event must not hide the interaction.
  ['touchstart', 'touchmove', 'mousedown', 'mousemove', 'wheel', 'keydown'].forEach(function(type) {
    document.addEventListener(type, restart, { capture: true, passive: true });
  });
  // The browser may show the page again from its cache without loading it.
  window.addEventListener('pageshow', restart);
  restart();
})();
