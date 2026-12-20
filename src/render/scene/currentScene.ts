// The one scene index for the page on screen, shared by the renderer (what to draw) and
// the editor (what is under the pointer). Both bring it up to date before reading.
import { SceneIndex } from './sceneIndex';

export const currentScene = new SceneIndex();
