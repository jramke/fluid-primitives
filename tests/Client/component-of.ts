import { createMachine } from '@zag-js/core';
import { Component, Machine } from '../../Resources/Private/Client';

const idle = createMachine<any>({ initialState: () => 'idle', states: { idle: {} } });

/** A component with this name and id that renders nothing, to find parts and clone templates with. */
export function componentOf(name: string, id: string): Component {
    class Plain extends Component {
        static componentName = name;
        initMachine(props: any) {
            return new Machine(idle, props);
        }
        initApi() {
            return {};
        }
        render() {}
    }
    return new Plain({ id }).init();
}
