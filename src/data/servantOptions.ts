import { localizedServantClass } from './options';
import servantData from './servant_data';
export const servantOptions = servantData.servants.map((servant) => ({
  value: servant.id,
  label: `${servant.collectionNo}. ${servant.name}${servant.anotherVersionName ? ` [${servant.anotherVersionName}]` : ''} (${localizedServantClass[servant.className]})`
}));
