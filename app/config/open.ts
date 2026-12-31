import {shell} from 'electron';

import {cfgPath} from './paths';

// true if it worked, false if not.
const openConfig = () => shell.openPath(cfgPath).then((error) => error === '');

export default openConfig;
