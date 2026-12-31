import type { StyleSpecification } from 'maplibre-gl';
import easyStyle from '../../../assets/styles/easy.json';
import { appConfig } from '../../app-config';

/** The map style (roads and water only), with the MapTiler key filled in. */
export const mapStyle: StyleSpecification = JSON.parse(
  JSON.stringify(easyStyle).replaceAll('{MAPTILER_KEY}', appConfig.mapTilerKey)
);
