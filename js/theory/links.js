// Які уроки теорії потрібні на яких кроках виробу: { виріб: { крок: урок } }.
// Крок пишемо без префікса дизайну: «kit-mark» і «raketa-mark» обидва стають «mark».
// Новий виріб може мати такий самий список у себе, у полі theory.

const flat = { mark: 'rozmichannia', drill: 'sverdlinnia', windows: 'lobzyk', outer: 'lobzyk', clean: 'shlifuvannia', burn: 'ozdoblennia', varnish: 'ozdoblennia' };

export const LINKS = {
  robot: { mark: 'rozmichannia', cut: 'pyliannia', centers: 'rozmichannia', drill: 'sverdlinnia', sand: 'shlifuvannia', paint: 'ozdoblennia', oil: 'ozdoblennia' },
  pidstavka: { mark: 'rozmichannia', cut: 'pyliannia', lines: 'rozmichannia', drill: 'sverdlinnia', slots: 'ziednannia', arch: 'lobzyk', fit: 'ziednannia', sand: 'shlifuvannia', burn: 'ozdoblennia', oil: 'ozdoblennia' },
  servetnytsia: {
    mark: 'rozmichannia', cut: 'pyliannia', corners: 'pyliannia', fret: 'lobzyk', chamfer: 'shlifuvannia', round: 'shlifuvannia', even: 'shlifuvannia', sand: 'shlifuvannia', drill: 'sverdlinnia',
    dry: 'skleiuvannia', side1: 'skleiuvannia', side2: 'skleiuvannia', join: 'ziednannia', burn: 'ozdoblennia', oil: 'ozdoblennia',
  },
  shkatulka: {
    kit: 'derevyna', dry: 'ziednannia', sandin: 'shlifuvannia', prime: 'skleiuvannia', walls: 'skleiuvannia', level: 'shlifuvannia', close: 'skleiuvannia', sandout: 'shlifuvannia',
    mark: 'rozmichannia', saw: 'pyliannia', flat: 'shlifuvannia', finish: 'ozdoblennia', hinge: 'sverdlinnia',
  },
  lampa: { mark: 'rozmichannia', cut: 'lobzyk', drill: 'sverdlinnia', neck: 'ziednannia', box: 'skleiuvannia', body: 'skleiuvannia', sand: 'shlifuvannia', paint: 'ozdoblennia', oil: 'ozdoblennia' },
  brelok: flat,
  prykrasy: flat,
  pidhariache: { cut: 'pyliannia', fit: 'derevyna', glue: 'skleiuvannia', clamp: 'skleiuvannia', flat: 'shlifuvannia', trim: 'pyliannia', corners: 'shlifuvannia', burn: 'ozdoblennia', oil: 'ozdoblennia' },
  organizer: {
    mark: 'rozmichannia', cut: 'lobzyk', slots: 'lobzyk', cross: 'ziednannia', inside: 'shlifuvannia', walls: 'skleiuvannia', bottom: 'skleiuvannia', smooth: 'shlifuvannia', burn: 'ozdoblennia', oil: 'ozdoblennia',
  },
  igrashka: { try: 'shvy', face: 'shvy', join: 'shvy', close: 'shvy' },
  strinhart: { sand: 'shlifuvannia', stain: 'ozdoblennia' },
  hodivnytsia: { mark: 'rozmichannia', cut: 'lobzyk', window: 'lobzyk', drill: 'sverdlinnia', smooth: 'shlifuvannia', body: 'ziednannia', roof: 'ziednannia', paint: 'ozdoblennia' },
  mashynka: { cut: 'pyliannia', holes: 'sverdlinnia', frame: 'skleiuvannia', wheels: 'lobzyk', round: 'shlifuvannia' },
  labirynt: { mark: 'lobzyk', drill: 'sverdlinnia', smooth: 'shlifuvannia', frame: 'skleiuvannia', saw: 'pyliannia', walls: 'skleiuvannia', paint: 'ozdoblennia' },
};
